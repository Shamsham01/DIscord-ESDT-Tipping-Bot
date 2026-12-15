---
description: Complete reference of all admin commands for managing the ESDT Tipping Bot
---

# Admin Commands Reference

Complete reference of all admin commands for managing the bot.

## Project Management

### `/register-project`
Register a new project with auto-generated wallet.

**Usage**: `/register-project project-name supported-tokens [project-logo-url] [user-input]`

**Parameters**:
- `project-name` (Required): Unique name for the project
- `supported-tokens` (Required): Comma-separated list of token tickers
- `project-logo-url` (Optional): URL to project logo image
- `user-input` (Optional): Additional notes

**Example**:
```
/register-project MainWallet REWARD-cf6eac,EGLD https://logo.png
```

**Note**: The bot automatically generates a new MultiversX wallet for your project. Wallet details (address, seed phrase, PEM file) will be displayed in the command response and sent to you via DM. Make sure to save the PEM file and seed phrase securely. Top up the wallet with **EGLD** for blockchain fees (at least **0.08 EGLD** recommended). On-chain sends require an **active on-chain plan** ([On-Chain Subscription Plan](on-chain-subscription.md)). MakeX usage fees are waived for whitelisted project and Community Fund wallets when the plan is active.

### `/update-project`
Update project settings.

**Usage**: `/update-project project-name [new-project-name] [wallet-address] [wallet-pem] [supported-tokens] [project-logo-url] [user-input]`

**Examples**:
```
/update-project MainWallet project-logo-url:https://new-logo.png
/update-project Community Fund supported-tokens:REWARD-cf6eac,EGLD
/update-project MainWallet supported-tokens:REWARD-cf6eac,EGLD,USDC
```

### `/list-projects`
List all registered projects.

**Usage**: `/list-projects [public]`

### `/delete-project`
Delete a project (requires "DELETE" confirmation).

**Usage**: `/delete-project project-name confirm:DELETE`

**⚠️ Warning**: This action cannot be undone!

### `/set-community-fund`
Create and set Community Fund (auto-generated wallet).

**Usage**: `/set-community-fund fund-name supported-tokens`

**Example**:
```
/set-community-fund MainFund REWARD-cf6eac,EGLD
```

---

## On-Chain Subscription

### `/subscribe-on-chain-plan`
Subscribe or renew the server's on-chain plan (withdrawals, admin sends, swaps, MakeX whitelist).

**Usage**: `/subscribe-on-chain-plan plan`

**Parameters**:
- `plan` (Required): `1_month` (10 USDC), `3_months` (20 USDC), `6_months` (40 USDC), or `12_months` (60 USDC)

**Payment flow**:
1. Provisional MakeX whitelist written **before** on-chain broadcast (if Community Fund not already whitelisted)
2. USDC transferred on-chain from Community Fund to treasury; tx confirmed on MultiversX
3. Whitelist confirmed on success, or rolled back on failure
4. Subscription end date updated (renewals stack on existing end date)
5. USDC deducted from subscribing admin's Virtual Account

**Requirements**: Administrator permission, Community Fund configured, sufficient USDC in admin VA and Community Fund on-chain.

**Example**:
```
/subscribe-on-chain-plan plan:3_months
```

See **[On-Chain Subscription Plan](on-chain-subscription.md)** for full gating rules and pricing.

### `/on-chain-subscription-status`
View on-chain plan status, expiry, subscribing admin, and MakeX whitelist entries.

**Usage**: `/on-chain-subscription-status`

Shows:
- Active / inactive status
- Valid-until date and plan length
- Who subscribed (`subscribed_by_discord_id`)
- Guild wallet count and MakeX whitelist preview

---

## Token & NFT Management

### `/send-esdt`
Send ESDT tokens to a user.

**Usage**: `/send-esdt project-name user-tag token-ticker amount [memo]`

**Example**:
```
/send-esdt MainWallet @user REWARD-cf6eac 100 "Welcome bonus"
```

### `/send-nft`
Send NFT or SFT to a user.

**Usage**: `/send-nft project-name collection nft-name user-tag [memo] [amount]`

**Note**: Supports both NFTs and SFTs. For SFTs, specify the `amount` parameter.

**Example**:
```
/send-nft MainWallet COLLECTION-abc123 NFT-NAME @user "Airdrop"
```

For SFTs:
```
/send-nft MainWallet COLLECTION-abc123 SFT-NAME @user "Airdrop" amount:5
```

### `/house-tip`
Tip user from House Balance.

**Usage**: `/house-tip user token amount source [memo]`

**Parameters**:
- `user`: Discord user to tip
- `token`: Token ticker
- `amount`: Amount to send
- `source`: Which house to use (`betting`, `auction`, `lottery`, or `drop`)
- `memo` (Optional): Note about the tip

**Example**:
```
/house-tip @user REWARD-cf6eac 500 betting "Reward for participation"
```

### `/update-token-metadata`
Update token information.

**Usage**: `/update-token-metadata token-ticker name decimals`

**Example**:
```
/update-token-metadata REWARD-cf6eac REWARD 18
```

---

## Activity Management

### `/create-lottery`
Create a new lottery game.

**Usage**: `/create-lottery winning-numbers total-numbers token ticket-price drawing-frequency [house-commission] [channel] [initial-prize-pool]`

**Parameters**:
- `winning-numbers`: Number of numbers to match (e.g., `3`)
- `total-numbers`: Total pool of numbers (e.g., `50`)
- `token`: Token ticker for tickets
- `ticket-price`: Price per ticket
- `drawing-frequency`: `daily`, `weekly`, or `manual`
- `house-commission` (Optional): House commission percentage
- `channel` (Optional): Channel to post lottery
- `initial-prize-pool` (Optional): Starting prize pool from Lottery House

**Example**:
```
/create-lottery 3 50 REWARD-cf6eac 10 daily 5 #lottery 1000
```

### `/create-fixtures`
Choose which upcoming football matches to post for betting.

**Usage**: `/create-fixtures competition token amount [channel]`

**Parameters**:
- `competition`: Competition code (e.g., `PL` for Premier League, `WC` for FIFA World Cup)
- `token`: Token ticker for bets
- `amount`: Bet amount per match
- `channel` (Optional): Channel to post matches

**How it works**: The bot shows a private dropdown of upcoming matches from football-data.org, with kickoff times in UTC. Select the games you want (use **Previous** and **Next** if needed), then click **Post selected**. Only selected games are saved and posted. **Cancel** or leaving the picker to expire posts nothing.

**Example**:
```
/create-fixtures PL REWARD-cf6eac 100 #betting
```

### `/create-auction`
Create an NFT or SFT auction.

**Usage**: `/create-auction collection nft-name starting-amount duration [token] [min-bid-increase] [title] [description] [amount]`

**Note**: Supports both NFTs and SFTs. For SFTs, specify the `amount` parameter to set the quantity being auctioned.

**Parameters**:
- `collection`: NFT/SFT collection identifier
- `nft-name`: Specific NFT/SFT name
- `starting-amount`: Starting bid amount
- `duration`: Auction duration in hours
- `token` (Optional): Token for bidding
- `amount` (Optional): Quantity for SFTs (default: 1 for NFTs)
- `min-bid-increase` (Optional): Minimum bid increase
- `title` (Optional): Auction title
- `description` (Optional): Auction description

**Example**:
```
/create-auction COLLECTION-abc123 NFT-NAME 100 24 REWARD-cf6eac 10
```

### `/update-lottery`
Update an existing lottery (Admin only).

**Usage**: `/update-lottery lottery_id [topup_prize_pool] [update_ticket_price]`

**Parameters**:
- `lottery_id` (Required): Select the lottery to update
- `topup_prize_pool` (Optional): Amount to add to prize pool from Lottery House
- `update_ticket_price` (Optional): New ticket price for future purchases

**Important**: Only LIVE lotteries can be updated. At least one update option must be provided.

**Example**:
```
/update-lottery lottery-123 topup_prize_pool:500 update_ticket_price:15
```

### `/update-football-match`
Top up the bonus pot (prize pool) for an existing football match (Admin only).

**Usage**: `/update-football-match game_id topup-pot-size`

**Parameters**:
- `game_id` (Required): Select the match to update
- `topup-pot-size` (Required): Amount to add to the bonus pot (prize pool)

**Important**: Only matches with status SCHEDULED, TIMED, or IN_PLAY can be updated. This adds to the existing bonus pot, creating a larger prize pool for winners.

**Example**:
```
/update-football-match 12345 topup-pot-size:200
```

This adds 200 tokens to the bonus pot, increasing the total prize pool for this match.

### `/create-staking-pool`
Create a new NFT staking pool.

**Usage**: `/create-staking-pool collection_ticker reward_token_identifier initial_supply reward_per_nft_per_day duration_months [pool_name] [staking_total_limit] [staking_limit_per_user]`

**Note:** Required parameters must be provided before optional parameters.

**Parameters**:
- `collection_ticker` (Required): Collection identifier for stakable NFTs
- `reward_token_identifier` (Required): Token identifier for rewards
- `initial_supply` (Required): Initial reward supply amount
- `reward_per_nft_per_day` (Required): Daily reward per NFT
- `duration_months` (Required): Pool duration in months (1-12)
- `pool_name` (Optional): Display name for the pool
- `staking_total_limit` (Optional): Maximum NFTs that can be staked
- `staking_limit_per_user` (Optional): Maximum NFTs per user

**Pool creation fee**: One-time REWARD fee (~$5 USD equivalent) applies unless the server has an **active on-chain plan** (fee waived). Initial reward supply is always charged from the creator's Virtual Account.

**Example**:
```
/create-staking-pool COLLECTION-abc123 REWARD-cf6eac 10000 10 "My Pool" 1000 50 6
```

### `/update-staking-pool`
Update an existing staking pool.

**Usage**: `/update-staking-pool staking_pool [topup_staking_pool] [change_reward_per_nft] [increase_nft_pool_limit] [increase_user_staking_limit] [trait_filter_action] [trait_filter_type] [trait_filter_value] [trait_filter_index]`

**Parameters**:
- `staking_pool` (Required): Select the pool to update
- `topup_staking_pool` (Optional): Add more tokens to pool supply
- `change_reward_per_nft` (Optional): Update daily reward per NFT
- `increase_nft_pool_limit` (Optional): Increase total NFT limit
- `increase_user_staking_limit` (Optional): Increase per-user limit
- `trait_filter_action` (Optional): Manage trait filters (`add`, `remove`, `clear`)
- `trait_filter_type` (Optional): Trait type for filtering
- `trait_filter_value` (Optional): Specific trait value
- `trait_filter_index` (Optional): Filter index to remove

**Note**: Only the pool creator can update their pool.

**Example**:
```
/update-staking-pool pool-123 topup_staking_pool:5000 change_reward_per_nft:15
```

### `/close-staking-pool`
Close a staking pool and return NFTs to users.

**Usage**: `/close-staking-pool staking_pool_name`

**Parameters**:
- `staking_pool_name` (Required): Select the pool to close

**Note**: Only the pool creator can close their pool. All NFTs are returned and final rewards are distributed.

**Example**:
```
/close-staking-pool pool-123
```

### `/start-drop-game-automation`
Start the DROP Game automation system with hourly rounds and weekly leaderboard.

**Usage**: `/start-drop-game-automation token-ticker base-amount min-droppers [collection-identifier] [nft-collection-multiplier]`

**Parameters**:
- `token-ticker` (Required): Token identifier for airdrop rewards (e.g., `REWARD-cf6eac`)
- `base-amount` (Required): Base amount per point for weekly airdrops (e.g., `10`)
- `min-droppers` (Required): Minimum number of participants required to close a round (e.g., `5`)
- `collection-identifier` (Optional): NFT collection identifier for supporter status calculation
- `nft-collection-multiplier` (Optional): Enable NFT-based multiplier system (`true` or `false`)

**Example**:
```
/start-drop-game-automation token-ticker:REWARD-cf6eac base-amount:10 min-droppers:5 collection-identifier:COLLECTION-abc123 nft-collection-multiplier:true
```

**Note**: Once started, the game runs automatically with hourly rounds. Users participate by reacting with 🪂 emoji. Weekly airdrops are distributed every Sunday at 18:00 ECT in the specified reward token.

### `/stop-drop-game-automation`
Stop the active DROP Game automation.

**Usage**: `/stop-drop-game-automation`

**Note**: This stops the automated game system. Current round will complete, but no new rounds will be created.

### `/show-drop-game-leaderboard`
Display the current weekly leaderboard with points and rankings.

**Usage**: `/show-drop-game-leaderboard [public]`

**Parameters**:
- `public` (Optional): Show leaderboard publicly or privately

Shows:
- Current week's top participants
- Points earned
- Supporter status (if multiplier enabled)
- Rankings

---

## Monitoring & Debugging

### `/server-balances`
View server-wide virtual account summary.

**Usage**: `/server-balances [public]`

Shows:
- Total virtual account balances
- House balance
- Community Fund balance
- Token breakdowns

### `/house-balance`
View House Balance (earnings, spending, PNL).

**Usage**: `/house-balance [public]`

Shows:
- **Betting House**: Earnings, Spending, PNL
- **Auction House**: Earnings, Spending, PNL
- **Lottery House**: Earnings, Spending, PNL
- **Drop House**: Earnings, Spending, PNL

### `/blockchain-status`
Check blockchain listener status.

**Usage**: `/blockchain-status`

Shows:
- Listener status (running/stopped)
- Number of monitored wallets
- Polling interval
- Processed transaction count

### `/list-wallets`
List registered wallets.

**Usage**: `/list-wallets [filter] [page] [public]`

**Parameters**:
- `filter` (Optional): Filter by username or wallet address
- `page` (Optional): Page number for pagination
- `public` (Optional): Show publicly or privately

### `/check-community-fund-balance`
Check Community Fund **EGLD** for on-chain fees and mass-withdraw estimates.

**Usage**: `/check-community-fund-balance [transfers]`

**Parameters**:
- `transfers` (Optional): Number of transfers to check (default: 1). Also estimates EGLD for a full mass refund/withdraw if virtual accounts hold balances.

Shows:
- EGLD balance vs required EGLD (minimum **0.08 EGLD**, or higher for many on-chain transactions)
- Mass-withdraw transaction breakdown (ESDT + NFT bulk + SFT)
- Community Fund wallet address
- Note that MakeX usage fees are waived when on-chain plan is active (whitelist)
- Reminder to check `/on-chain-subscription-status` if on-chain operations fail

### `/sync-community-fund-ledger`
Compare virtual account ledger totals vs Community Fund **on-chain** holdings (MultiversX API).

**Usage**: `/sync-community-fund-ledger`

Shows:
- Whether ESDT, NFT, and SFT ledger totals match the Community Fund wallet
- Mismatch samples (on-chain vs VA + house balances) when out of sync
- Use this to detect ledger or deposit/withdraw issues

### `/update-usernames`
Update Discord usernames for all virtual accounts.

**Usage**: `/update-usernames`

Updates usernames in the database to match current Discord usernames.

### `/test-football-api`
Test Football-Data.org API connectivity.

**Usage**: `/test-football-api`

Verifies that the Football-Data.org API is accessible and working.

### `/debug-server-config`
Debug server configuration.

**Usage**: `/debug-server-config`

Shows detailed server configuration information for troubleshooting.

### `/debug-user`
Debug user information.

**Usage**: `/debug-user user`

Shows detailed information about a specific user for troubleshooting.

### `/delete-all-server-data`
Delete ALL server data and perform mass refund (requires "DELETE ALL DATA" confirmation).

**Usage**: `/delete-all-server-data confirm:"DELETE ALL DATA"`

**⚠️ WARNING**: This is a destructive operation that cannot be undone! It will:
- Delete all projects
- Delete all user wallets
- Delete all virtual accounts
- Delete all game data
- Delete all activity data
- Perform mass refunds (if possible)

---

## Utility Commands

### `/show-community-fund-address`
Display the Community Fund wallet address and QR code.

**Usage**: `/show-community-fund-address [public]`

Shows:
- Community Fund wallet address
- QR code (auto-generated)
- Supported tokens

### `/get-competition`
View last used competition code.

**Usage**: `/get-competition`

Useful for remembering which competition code was used for football betting.

---

## NFT role verification

**Before using these commands:** grant the bot **Manage Roles** (default OAuth invite in **[Getting started → Invite the bot](getting-started/README.md)**) and ensure the bot’s role sits **above** any role it assigns.

Rules tie a **role** to MultiversX **NFT collections** with configurable **eligibility modes** (`wallet_or_va`, `wallet_and_va`, etc.). Automated sync **spreads members evenly over 24 hours**; **`run-now`** still syncs the server immediately.

### `/nft-role-verification create`

**New rule**: `/nft-role-verification create role notification-channel collections [match-mode] [min-count] [eligibility]`

**Update a rule**: `/nft-role-verification create rule-id:<uuid> [role] [notification-channel] [collections] [match-mode] [min-count] [eligibility]` (supply only the fields you want to change)

**Parameters**:
- `rule-id` (Optional): UUID — autocomplete. If **set**, updates that rule using whichever fields you also provide (e.g. `notification-channel`, `role`, `collections`, `match-mode`, `min-count`, `eligibility`). Omitted fields are left unchanged; the reply lists what changed.
- `role` — Required **when creating** — Discord role to grant when eligible
- `notification-channel` — Required **when creating** — channel for setup confirmation and sync notices
- `collections` — Required **when creating** — comma-separated collection tickers
- `match-mode` (Optional): `any` (default) or `all`
- `min-count` (Optional): Minimum count per collection (default `1`)
- `eligibility` (Optional): Slash default **`wallet_or_va`** on create (wallet + VA **counts are summed** per collection). On update it changes only when you explicitly pick a value. Alternatives `wallet_and_va`, `wallet_only`, `va_only`

After inserting a **new** rule, the bot posts a confirmation embed in the notification channel.

### `/nft-role-verification list`

**Usage**: `/nft-role-verification list`

Lists rules (with UUIDs) and provides a select menu to toggle enabled/disabled (up to 25 rules).

### `/nft-role-verification delete`

**Usage**: `/nft-role-verification delete rule-id`

**Parameters**:
- `rule-id` (Required): Rule UUID — pick from **autocomplete** (`RoleName · first8…last8`) or paste the full id from `list`.

### `/nft-role-verification toggle`

**Usage**: `/nft-role-verification toggle rule-id`

Flips `enabled` for the rule.

**Parameters**:
- `rule-id` (Required): Rule UUID — pick from **autocomplete** (`RoleName · first8…last8`) or paste the full id from `list`.

### `/nft-role-verification run-now`

**Usage**: `/nft-role-verification run-now [rule-id]`

Runs the sync immediately for this guild and returns a short summary.

**Parameters**:
- `rule-id` (Optional): Sync **only** this rule — pick from **autocomplete** or paste the full UUID. Omit to sync **all enabled** rules.

---

## Command Permissions

All admin commands require **Administrator** permissions in the Discord server.

If you don't have administrator permissions, contact your server admins.

---

## Best Practices

### Project Management

- Use separate wallets for different purposes
- Keep project logos updated; Community Fund QR codes are auto-generated
- Regularly review and update supported tokens
- Monitor project balances

### Activity Management

- Set reasonable bet amounts and ticket prices
- Monitor House Balance regularly
- Use House Balance to seed initial prize pools
- Track activity performance

### Monitoring

- Check blockchain listener status regularly
- Monitor server balances
- Review House Balance PNL
- Keep usernames updated

### Security

- Never share PEM files
- Use new wallets for the bot
- Keep minimal tokens in bot wallets
- Regularly review registered wallets

---

For more detailed information on specific commands, refer to the relevant sections in the documentation.
