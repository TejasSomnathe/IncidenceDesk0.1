# StockPilot — Smart Inventory & Order Management Platform

A professional MERN stack inventory and order management application built for Software Developer Intern technical assessment.

## Features

### Authentication & Authorization
- JWT-based authentication with bcrypt password hashing
- Role-based access control (Admin, Manager, Staff)
- Account activation/deactivation
- Secure password reset flow

### Product Management
- Full CRUD operations for products
- SKU-based unique identification
- Categories, pricing, reorder levels
- Soft delete (deactivation)

### Warehouse Management
- Multi-warehouse support
- Unique warehouse codes
- Address and location tracking
- Activation status

### Supplier Management
- Supplier profiles with contact information
- Email validation
- Active/inactive status

### Inventory Management
- Real-time stock tracking across warehouses
- On-hand, reserved, and available quantities
- Low-stock detection with configurable reorder levels
- Inventory value calculation (cost-based)

### Purchase Orders
- Draft → Ordered → Partially Received → Received workflow
- Supplier and warehouse selection
- Partial receipt support
- Automatic inventory updates on receipt
- Stock movement ledger entries

### Sales Orders
- Draft → Confirmed → Fulfilled workflow
- Customer management
- Stock reservation on confirmation (prevents overselling)
- Fulfillment reduces both on-hand and reserved quantities
- Cancellation releases reservations

### Stock Movement Ledger
- Immutable audit trail of all inventory changes
- Movement types: Purchase Receipt, Order Reservation, Order Release, Order Fulfillment, Adjustment In/Out
- Reference tracking (Purchase Order, Sales Order, Manual Adjustment)
- Filtering and pagination

### Dashboard & Analytics
- KPI cards: products, stock levels, orders, inventory value
- Inventory by warehouse
- Low-stock alerts
- Recent activity feeds
- Top-selling products
- Monthly sales metrics

## Tech Stack

### Backend
- Node.js + Express.js
- MongoDB + Mongoose
- JWT authentication
- bcryptjs password hashing
- Helmet, CORS, Morgan, Rate Limiting

### Frontend
- React 18 + Vite
- React Router v6
- Context API for state management
- Axios for API communication
- Plain CSS with CSS Variables

### Testing
- Jest + Supertest
- mongodb-memory-server (replica set for transactions)

## Project Structure

```
stockpilot/
├── server/                 # Backend
│   ├── src/
│   │   ├── config/         # Database configuration
│   │   ├── controllers/    # Request handlers
│   │   ├── middleware/     # Auth, error handling
│   │   ├── models/         # Mongoose schemas
│   │   ├── routes/         # API route definitions
│   │   ├── services/       # Business logic & transactions
│   │   ├── utils/          # Helpers (errors, tokens, validators)
│   │   ├── app.js          # Express app setup
│   │   └── server.js       # Entry point
│   ├── scripts/            # Seed scripts
│   ├── tests/              # Jest test suites
│   ├── package.json
│   └── .env.example
├── client/                 # Frontend
│   ├── src/
│   │   ├── api/            # API client modules
│   │   ├── components/     # Reusable UI components
│   │   ├── context/        # React Context providers
│   │   ├── pages/          # Page components
│   │   ├── styles/         # CSS stylesheets
│   │   ├── utils/          # Formatters, validators
│   │   ├── App.jsx         # Route definitions
│   │   └── main.jsx        # Entry point
│   ├── package.json
│   └── .env.example
└── README.md
```

## Getting Started

### Prerequisites
- Node.js 18+
- MongoDB (replica set required for transactions)

### MongoDB Replica Set Setup (Local Windows)

```powershell
# Create data directories
mkdir C:\data\db\rs0-1
mkdir C:\data\db\rs0-2
mkdir C:\data\db\rs0-3

# Start replica set members (in separate terminals)
mongod --replSet rs0 --port 27017 --dbpath C:\data\db\rs0-1 --bind_ip localhost
mongod --replSet rs0 --port 27018 --dbpath C:\data\db\rs0-2 --bind_ip localhost
mongod --replSet rs0 --port 27019 --dbpath C:\data\db\rs0-3 --bind_ip localhost

# Initialize replica set (in mongosh)
rs.initiate({
  _id: "rs0",
  members: [
    { _id: 0, host: "localhost:27017" },
    { _id: 1, host: "localhost:27018" },
    { _id: 2, host: "localhost:27019" }
  ]
})
```

Or use MongoDB Atlas (free tier supports replica sets).

### Installation

```powershell
# Backend
cd server
cp .env.example .env
# Edit .env with your configuration
npm install
npm run dev

# Frontend (in new terminal)
cd client
cp .env.example .env
npm install
npm run dev
```

### Environment Variables

**Backend (.env)**
```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/stockpilot?replicaSet=rs0
JWT_SECRET=your-long-random-secret
JWT_EXPIRES_IN=1d
ADMIN_NAME=StockPilot Admin
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=secure-password
CLIENT_URL=http://localhost:5173
NODE_ENV=development
BCRYPT_SALT_ROUNDS=12
```

**Frontend (.env)**
```env
VITE_API_URL=http://localhost:5000/api
```

### Seeding

```powershell
# Create admin user
cd server
npm run seed:admin

# Optional: Create demo data
npm run seed:demo
```

### Running Tests

```powershell
cd server
npm test
```

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register (creates Staff account)
- `POST /api/auth/login` - Login
- `GET /api/auth/me` - Get current user

### Users (Admin only)
- `GET /api/users` - List users
- `POST /api/users` - Create Manager/Staff
- `PATCH /api/users/:id` - Update user
- `PATCH /api/users/:id/toggle-status` - Activate/Deactivate

### Warehouses (Admin write)
- `GET /api/warehouses` - List warehouses
- `POST /api/warehouses` - Create warehouse
- `PATCH /api/warehouses/:id` - Update warehouse

### Products (Admin/Manager write)
- `GET /api/products` - List products
- `POST /api/products` - Create product
- `PATCH /api/products/:id` - Update product

### Suppliers (Admin/Manager write)
- `GET /api/suppliers` - List suppliers
- `POST /api/suppliers` - Create supplier
- `PATCH /api/suppliers/:id` - Update supplier

### Inventory
- `GET /api/inventory` - List inventory (with filters)
- `GET /api/inventory/movements` - Stock movement ledger
- `POST /api/inventory/adjustments` - Adjust stock (Admin/Manager)

### Purchase Orders (Admin/Manager)
- `GET /api/purchase-orders` - List orders
- `POST /api/purchase-orders` - Create draft
- `POST /api/purchase-orders/:id/place` - Place order
- `POST /api/purchase-orders/:id/receive` - Receive stock
- `POST /api/purchase-orders/:id/cancel` - Cancel order

### Sales Orders
- `GET /api/sales-orders` - List orders
- `POST /api/sales-orders` - Create draft (all roles)
- `POST /api/sales-orders/:id/confirm` - Confirm (reserves stock)
- `POST /api/sales-orders/:id/fulfill` - Fulfill
- `POST /api/sales-orders/:id/cancel` - Cancel

### Dashboard
- `GET /api/dashboard/summary` - Dashboard metrics

## Role Permissions

| Feature | Admin | Manager | Staff |
|---------|-------|---------|-------|
| Users | Full | View | - |
| Warehouses | Full | View | View |
| Products | Full | Full | View |
| Suppliers | Full | Full | View |
| Purchase Orders | Full | Full | View |
| Receive Stock | Full | Full | - |
| Sales Orders | Full | Full | Create Draft |
| Confirm Orders | Full | Full | - |
| Fulfill Orders | Full | Full | - |
| Inventory Adjustments | Full | Full | - |
| Stock Movements | Full | Full | - |
| Dashboard | Full | Full | View |

## Database Design

### Key Models
- **User**: name, email, passwordHash, role, isActive
- **Warehouse**: name, code, address, city, state, isActive
- **Product**: name, sku, description, category, unitPrice, costPrice, reorderLevel, isActive
- **Supplier**: name, email, phone, address, city, isActive
- **Inventory**: warehouse, product, quantityOnHand, quantityReserved (compound unique index)
- **PurchaseOrder**: number, supplier, warehouse, items[], status, dates
- **SalesOrder**: number, customer, warehouse, items[], subtotal, status, dates
- **StockMovement**: warehouse, product, movementType, quantity, reference, performedBy

### Inventory Calculations
```
Available Quantity = quantityOnHand - quantityReserved
Low Stock = availableQuantity <= reorderLevel
Inventory Value = quantityOnHand × costPrice
```

## Transactions

All critical operations use MongoDB transactions:
- Purchase order receipt
- Sales order confirmation
- Sales order fulfillment
- Sales order cancellation
- Inventory adjustments

## Testing

Run the test suite:
```bash
cd server
npm test
```

Tests cover:
- Authentication flows
- Role-based authorization
- Product/Warehouse/Supplier CRUD
- Purchase order workflow
- Sales order workflow
- Inventory management
- Transaction integrity
- Dashboard metrics

## Deployment

### Backend (Render/Heroku)
- Set environment variables
- Ensure MongoDB Atlas connection string includes replicaSet
- Build command: `npm install`
- Start command: `npm start`

### Frontend (Vercel/Netlify)
- Set `VITE_API_URL` to backend URL
- Build command: `npm run build`
- Output directory: `dist`
- Configure SPA fallback for React Router

## Documentation

- `docs/IMPLEMENTATION_GUIDE.md` - Interview preparation guide
- `AI_USAGE_LOG_TEMPLATE.md` - AI development activity log template

## License

MIT License - Built for technical assessment purposes.