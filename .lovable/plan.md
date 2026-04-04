## Ecoin Cross-Border Fuel Arbitrage System

### Phase 1: Database Schema (Migration)
Create tables for:
- `fuel_subsidy_rates` - country-level fuel prices and subsidy rates
- `fuel_redemptions` - voucher/redemption tracking
- `partner_stations` - gas station partner data
- `ecoin_purchases` - crypto purchase tracking
- Add 'partner' to app_role enum

### Phase 2: Pages & Components
1. **Enhanced Wallet** (`/wallet`) - Already exists, enhance with buy/send/redeem actions
2. **Buy Ecoin** (`/buy-ecoin`) - Crypto purchase flow with Trust Wallet guide
3. **Redeem Fuel** (`/redeem-fuel`) - Country selection, subsidy display, voucher generation
4. **Arbitrage Dashboard** (`/arbitrage`) - Cross-country price comparison
5. **Partner Portal** (`/partner`) - Voucher scanning/verification for gas stations

### Phase 3: Navigation Integration
- Add new routes to App.tsx
- Add relevant nav items to BottomNav

### Constraints
- Preserve all existing features
- Mobile-first, lightweight
- Use existing design system tokens
