/// Module: split_rule
///
/// The AUTOMATION layer. A `SplitRule` is a SHARED object that encodes how an
/// incoming payment is divided. Because it is shared, *anyone* who pays the
/// freelancer can run `execute_split` inside their own transaction, and the
/// money is distributed atomically on arrival — no manual action by the
/// freelancer (architecture doc, Part 2 & Part 5, PTB Flow 1).
///
/// Splits are expressed in BASIS POINTS that must sum to 10000 (= 100%).
module flowr::split_rule;

use sui::coin::{Self, Coin};
use sui::event;
use flowr::flowr_wallet::{Self, FlowrWallet};

// === Errors ===

/// tax_bps + savings_bps + liquid_bps must equal 10000.
const EBpsMustSumTo10000: u64 = 0;

// === Objects ===

/// Shared rule object. Stores the owner's address so the "liquid" remainder
/// routes back to the freelancer even when a third party triggers the split.
public struct SplitRule has key {
    id: UID,
    wallet_id: ID,
    /// The freelancer's main address — receives the liquid portion.
    owner: address,
    tax_bps: u64,
    savings_bps: u64,
    liquid_bps: u64,
    tax_address: address,
    savings_address: address,
}

// === Events (consumed by the backend indexer) ===

public struct RuleCreated has copy, drop {
    rule_id: ID,
    wallet_id: ID,
    owner: address,
}

public struct SplitExecuted has copy, drop {
    rule_id: ID,
    wallet_id: ID,
    payer: address,
    total: u64,
    tax_amt: u64,
    savings_amt: u64,
    liquid_amt: u64,
}

// === Public API ===

/// Create and SHARE a split rule, and mark the wallet's rule as active.
/// Called by the freelancer (the wallet owner).
public fun create_rule(
    wallet: &mut FlowrWallet,
    tax_bps: u64,
    savings_bps: u64,
    liquid_bps: u64,
    tax_address: address,
    savings_address: address,
    ctx: &mut TxContext,
) {
    // The real guarantee the doc calls "compile-time": a creation invariant.
    assert!(tax_bps + savings_bps + liquid_bps == 10000, EBpsMustSumTo10000);

    let rule = SplitRule {
        id: object::new(ctx),
        wallet_id: flowr_wallet::id(wallet),
        owner: ctx.sender(),
        tax_bps,
        savings_bps,
        liquid_bps,
        tax_address,
        savings_address,
    };

    flowr_wallet::set_split_rule_active(wallet, true);

    event::emit(RuleCreated {
        rule_id: object::id(&rule),
        wallet_id: flowr_wallet::id(wallet),
        owner: ctx.sender(),
    });

    transfer::share_object(rule);
}

/// Execute the split on an incoming payment, ATOMICALLY:
///   tax     -> tax_address
///   savings -> savings_address
///   liquid  -> the freelancer (rule.owner)
/// The remainder carries any rounding dust so nothing is ever lost.
/// Generic over the coin type `T`, so it works with SUI, USDC, etc.
public fun execute_split<T>(
    rule: &SplitRule,
    mut payment: Coin<T>,
    ctx: &mut TxContext,
) {
    let total = coin::value(&payment);
    let tax_amt = (total * rule.tax_bps) / 10000;
    let savings_amt = (total * rule.savings_bps) / 10000;

    let tax_coin = coin::split(&mut payment, tax_amt, ctx);
    let savings_coin = coin::split(&mut payment, savings_amt, ctx);
    let liquid_amt = coin::value(&payment); // remainder = liquid + dust

    transfer::public_transfer(tax_coin, rule.tax_address);
    transfer::public_transfer(savings_coin, rule.savings_address);
    transfer::public_transfer(payment, rule.owner);

    event::emit(SplitExecuted {
        rule_id: object::id(rule),
        wallet_id: rule.wallet_id,
        payer: ctx.sender(),
        total,
        tax_amt,
        savings_amt,
        liquid_amt,
    });
}

// === Accessors (for the frontend / tests) ===

public fun bps(rule: &SplitRule): (u64, u64, u64) {
    (rule.tax_bps, rule.savings_bps, rule.liquid_bps)
}

public fun addresses(rule: &SplitRule): (address, address, address) {
    (rule.tax_address, rule.savings_address, rule.owner)
}
