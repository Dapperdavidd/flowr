/// Unit tests for all three Flowr modules.
///
/// Uses `test_scenario` to simulate multiple transactions and multiple
/// senders (freelancer vs. paying client), which is required to exercise
/// shared objects (the SplitRule and EscrowVault) the way real PTBs would.
#[test_only]
module flowr::flowr_tests;

use sui::test_scenario::{Self as ts};
use sui::coin::{Self, Coin};
use sui::sui::SUI;
use flowr::flowr_wallet::{Self, FlowrWallet};
use flowr::split_rule::{Self, SplitRule};
use flowr::escrow_vault::{Self, EscrowVault};

// Test actors.
const FREELANCER: address = @0xF;
const PAYER: address = @0xC;
const TAX: address = @0xA;
const SAVINGS: address = @0xB;

// === flowr_wallet ===

#[test]
fun test_create_wallet() {
    let mut sc = ts::begin(FREELANCER);
    {
        let wallet = flowr_wallet::create_wallet(ts::ctx(&mut sc));
        assert!(flowr_wallet::owner(&wallet) == FREELANCER, 100);
        assert!(!flowr_wallet::split_rule_active(&wallet), 101);
        transfer::public_transfer(wallet, FREELANCER);
    };
    ts::end(sc);
}

// === split_rule ===

#[test]
fun test_create_rule_activates_wallet() {
    let mut sc = ts::begin(FREELANCER);
    {
        let wallet = flowr_wallet::create_wallet(ts::ctx(&mut sc));
        transfer::public_transfer(wallet, FREELANCER);
    };
    ts::next_tx(&mut sc, FREELANCER);
    {
        let mut wallet = ts::take_from_sender<FlowrWallet>(&sc);
        split_rule::create_rule(&mut wallet, 3000, 2000, 5000, TAX, SAVINGS, ts::ctx(&mut sc));
        assert!(flowr_wallet::split_rule_active(&wallet), 102);
        ts::return_to_sender(&sc, wallet);
    };
    ts::end(sc);
}

#[test, expected_failure(abort_code = flowr::split_rule::EBpsMustSumTo10000)]
fun test_create_rule_rejects_bad_bps() {
    let mut sc = ts::begin(FREELANCER);
    {
        let wallet = flowr_wallet::create_wallet(ts::ctx(&mut sc));
        transfer::public_transfer(wallet, FREELANCER);
    };
    ts::next_tx(&mut sc, FREELANCER);
    {
        let mut wallet = ts::take_from_sender<FlowrWallet>(&sc);
        // 3000 + 2000 + 4000 = 9000 != 10000 -> must abort
        split_rule::create_rule(&mut wallet, 3000, 2000, 4000, TAX, SAVINGS, ts::ctx(&mut sc));
        ts::return_to_sender(&sc, wallet);
    };
    ts::end(sc);
}

#[test]
fun test_execute_split_distributes_atomically() {
    let mut sc = ts::begin(FREELANCER);
    {
        let wallet = flowr_wallet::create_wallet(ts::ctx(&mut sc));
        transfer::public_transfer(wallet, FREELANCER);
    };
    // Freelancer sets a 30/20/50 rule (shared object).
    ts::next_tx(&mut sc, FREELANCER);
    {
        let mut wallet = ts::take_from_sender<FlowrWallet>(&sc);
        split_rule::create_rule(&mut wallet, 3000, 2000, 5000, TAX, SAVINGS, ts::ctx(&mut sc));
        ts::return_to_sender(&sc, wallet);
    };
    // A client pays 1_000_000 MIST through the rule.
    ts::next_tx(&mut sc, PAYER);
    {
        let rule = ts::take_shared<SplitRule>(&sc);
        let payment = coin::mint_for_testing<SUI>(1_000_000, ts::ctx(&mut sc));
        split_rule::execute_split<SUI>(&rule, payment, ts::ctx(&mut sc));
        ts::return_shared(rule);
    };
    // Verify each bucket received exactly its share.
    ts::next_tx(&mut sc, FREELANCER);
    {
        let tax_coin = ts::take_from_address<Coin<SUI>>(&sc, TAX);
        assert!(coin::value(&tax_coin) == 300_000, 200);
        ts::return_to_address(TAX, tax_coin);

        let sav_coin = ts::take_from_address<Coin<SUI>>(&sc, SAVINGS);
        assert!(coin::value(&sav_coin) == 200_000, 201);
        ts::return_to_address(SAVINGS, sav_coin);

        // Liquid (remainder) lands with the freelancer / wallet owner.
        let liquid = ts::take_from_address<Coin<SUI>>(&sc, FREELANCER);
        assert!(coin::value(&liquid) == 500_000, 202);
        ts::return_to_address(FREELANCER, liquid);
    };
    ts::end(sc);
}

// === escrow_vault ===

#[test]
fun test_escrow_lock_and_release() {
    let mut sc = ts::begin(PAYER);
    {
        let payment = coin::mint_for_testing<SUI>(2_000_000, ts::ctx(&mut sc));
        escrow_vault::lock_payment<SUI>(FREELANCER, b"Build landing page", payment, ts::ctx(&mut sc));
    };
    ts::next_tx(&mut sc, PAYER);
    {
        let mut vault = ts::take_shared<EscrowVault<SUI>>(&sc);
        assert!(escrow_vault::amount(&vault) == 2_000_000, 300);
        assert!(!escrow_vault::is_released(&vault), 301);
        escrow_vault::release<SUI>(&mut vault, ts::ctx(&mut sc));
        assert!(escrow_vault::is_released(&vault), 302);
        ts::return_shared(vault);
    };
    ts::next_tx(&mut sc, FREELANCER);
    {
        let received = ts::take_from_address<Coin<SUI>>(&sc, FREELANCER);
        assert!(coin::value(&received) == 2_000_000, 303);
        ts::return_to_address(FREELANCER, received);
    };
    ts::end(sc);
}

#[test, expected_failure(abort_code = flowr::escrow_vault::ENotPayer)]
fun test_escrow_release_rejects_non_payer() {
    let mut sc = ts::begin(PAYER);
    {
        let payment = coin::mint_for_testing<SUI>(1_000_000, ts::ctx(&mut sc));
        escrow_vault::lock_payment<SUI>(FREELANCER, b"x", payment, ts::ctx(&mut sc));
    };
    // The freelancer (not the payer) tries to release -> must abort.
    ts::next_tx(&mut sc, FREELANCER);
    {
        let mut vault = ts::take_shared<EscrowVault<SUI>>(&sc);
        escrow_vault::release<SUI>(&mut vault, ts::ctx(&mut sc));
        ts::return_shared(vault);
    };
    ts::end(sc);
}

#[test, expected_failure(abort_code = flowr::escrow_vault::EAlreadyReleased)]
fun test_escrow_rejects_double_release() {
    let mut sc = ts::begin(PAYER);
    {
        let payment = coin::mint_for_testing<SUI>(1_000_000, ts::ctx(&mut sc));
        escrow_vault::lock_payment<SUI>(FREELANCER, b"x", payment, ts::ctx(&mut sc));
    };
    ts::next_tx(&mut sc, PAYER);
    {
        let mut vault = ts::take_shared<EscrowVault<SUI>>(&sc);
        escrow_vault::release<SUI>(&mut vault, ts::ctx(&mut sc));
        // Second release on the same vault -> must abort.
        escrow_vault::release<SUI>(&mut vault, ts::ctx(&mut sc));
        ts::return_shared(vault);
    };
    ts::end(sc);
}
