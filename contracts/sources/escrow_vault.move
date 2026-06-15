/// Module: escrow_vault
///
/// The TRUST layer. A client locks funds into a SHARED `EscrowVault` against a
/// milestone. The funds are held by the vault itself (not by either party)
/// until the payer releases them to the recipient — atomically, once, and
/// never again (architecture doc, Part 4 & Part 5, PTB Flows 2 & 3).
///
/// Money is stored as a `Balance<T>` (raw value, no object identity) and only
/// re-wrapped into a `Coin<T>` at the moment of release. This is the correct
/// idiom — the doc's `coin::withdraw_all` does not exist.
module flowr::escrow_vault;

use sui::coin::{Self, Coin};
use sui::balance::{Self, Balance};
use sui::event;

// === Errors ===

/// Only the original payer may release the funds.
const ENotPayer: u64 = 0;
/// A vault can be released exactly once.
const EAlreadyReleased: u64 = 1;

// === Objects ===

/// Shared vault. `phantom T` records the coin type carried by the balance.
/// `has key` only — shared objects are never owned, so `store` isn't needed.
public struct EscrowVault<phantom T> has key {
    id: UID,
    payer: address,
    recipient: address,
    funds: Balance<T>,
    /// Milestone description (or its hash) the funds are locked against.
    milestone: vector<u8>,
    released: bool,
}

// === Events (consumed by the backend indexer) ===

public struct EscrowLocked has copy, drop {
    vault_id: ID,
    payer: address,
    recipient: address,
    amount: u64,
}

public struct EscrowReleased has copy, drop {
    vault_id: ID,
    recipient: address,
    amount: u64,
}

// === Public API ===

/// Client locks `payment` into a new shared vault for `recipient`.
public fun lock_payment<T>(
    recipient: address,
    milestone: vector<u8>,
    payment: Coin<T>,
    ctx: &mut TxContext,
) {
    let amount = coin::value(&payment);
    let vault = EscrowVault<T> {
        id: object::new(ctx),
        payer: ctx.sender(),
        recipient,
        funds: coin::into_balance(payment),
        milestone,
        released: false,
    };

    event::emit(EscrowLocked {
        vault_id: object::id(&vault),
        payer: ctx.sender(),
        recipient,
        amount,
    });

    transfer::share_object(vault);
}

/// Payer approves the work and releases the locked funds to the recipient.
/// Guards: caller must be the payer, and the vault must not be released yet.
public fun release<T>(
    vault: &mut EscrowVault<T>,
    ctx: &mut TxContext,
) {
    assert!(ctx.sender() == vault.payer, ENotPayer);
    assert!(!vault.released, EAlreadyReleased);

    vault.released = true;

    let amount = balance::value(&vault.funds);
    let payout = coin::from_balance(balance::withdraw_all(&mut vault.funds), ctx);
    transfer::public_transfer(payout, vault.recipient);

    event::emit(EscrowReleased {
        vault_id: object::id(vault),
        recipient: vault.recipient,
        amount,
    });
}

// === Accessors (for the frontend / tests) ===

public fun amount<T>(vault: &EscrowVault<T>): u64 {
    balance::value(&vault.funds)
}

public fun is_released<T>(vault: &EscrowVault<T>): bool {
    vault.released
}

public fun parties<T>(vault: &EscrowVault<T>): (address, address) {
    (vault.payer, vault.recipient)
}
