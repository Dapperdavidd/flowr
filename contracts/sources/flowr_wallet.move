/// Module: flowr_wallet
///
/// The IDENTITY layer. Every Flowr user owns exactly one `FlowrWallet`.
/// It does not hold money — it is the anchor the dashboard reads and the
/// object that records whether the user has an active split rule.
///
/// Kept deliberately separate from split/escrow logic (see architecture doc,
/// Part 4): the wallet module owns the others only through typed accessors.
module flowr::flowr_wallet;

use sui::event;

// === Objects ===

/// The root object. `key, store` so it can be owned and freely transferred.
public struct FlowrWallet has key, store {
    id: UID,
    owner: address,
    /// Flipped to true once the user creates a SplitRule.
    split_rule_active: bool,
    /// Creation time in ms — handy for the dashboard.
    created_at: u64,
}

// === Events (consumed by the backend indexer) ===

public struct WalletCreated has copy, drop {
    wallet_id: ID,
    owner: address,
}

// === Public API ===

/// Build a wallet object for the caller. Returned by value so it can be
/// composed inside a PTB; `initialize` is the convenience entry point.
public fun create_wallet(ctx: &mut TxContext): FlowrWallet {
    let wallet = FlowrWallet {
        id: object::new(ctx),
        owner: ctx.sender(),
        split_rule_active: false,
        created_at: ctx.epoch_timestamp_ms(),
    };
    event::emit(WalletCreated { wallet_id: object::id(&wallet), owner: ctx.sender() });
    wallet
}

/// One-click wallet creation: build it and send it to the caller.
entry fun initialize(ctx: &mut TxContext) {
    transfer::transfer(create_wallet(ctx), ctx.sender());
}

// === Accessors used by sibling modules (typed interface, no field leaks) ===

/// Called by `split_rule` when a rule is created/removed.
public fun set_split_rule_active(wallet: &mut FlowrWallet, active: bool) {
    wallet.split_rule_active = active;
}

public fun owner(wallet: &FlowrWallet): address {
    wallet.owner
}

public fun id(wallet: &FlowrWallet): ID {
    object::id(wallet)
}

public fun split_rule_active(wallet: &FlowrWallet): bool {
    wallet.split_rule_active
}
