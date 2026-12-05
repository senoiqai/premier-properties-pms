# Premier Properties — Frontend API Integration Guide

This document describes the frontend service contracts, environment configuration, authentication hooks, and role-based UI boundaries so the separate backend engineering team can integrate real REST APIs and Better Auth with minimal friction.

## 1. Environment Configuration

Copy `.env.example` to `.env.local`:

```env
NEXT_PUBLIC_API_BASE_URL=http://localhost:4000/api/v1
NEXT_PUBLIC_USE_MOCK_DATA=false
```

- When `NEXT_PUBLIC_USE_MOCK_DATA=true` (default during frontend-only development), all service calls in `src/services/api/index.ts` resolve against the isolated in-memory adapter in `src/services/mock/mock-service.ts`.
- When `NEXT_PUBLIC_USE_MOCK_DATA=false`, all service calls automatically route through `src/lib/api-client.ts` (`fetch` with `credentials: "include"` and JSON headers) to `NEXT_PUBLIC_API_BASE_URL`.

## 2. Authentication (Better Auth Handoff)

- **Login Screen:** `src/app/(auth)/login/page.tsx` collects `email` and `password` (no role selector).
- **Auth Context:** `src/hooks/use-auth.tsx` currently wraps a temporary mock auth adapter (`authService.signIn`).
- **Backend Integration Steps:**
  1. Replace `authService.signIn` / session hydration in `src/hooks/use-auth.tsx` with the Better Auth client (`authClient.signIn.email`, `authClient.useSession`, `authClient.signOut`).
  2. Return the authenticated user object matching `AuthUser` in `src/types/entities.ts`, including `role` (`UserRole`) and assigned `branchId`.
  3. Wire the Forgot Password dialog submit handler to Better Auth's `forgetPassword` endpoint.
  4. **Security Notice:** Frontend `PermissionGate`, `RoleGuard`, and `usePermissions` are presentation-only helpers. Every backend endpoint must enforce authoritative RBAC and branch-level access control.

## 3. REST Endpoint Contract Map

All TypeScript request/response interfaces are strictly defined in `src/types/entities.ts` and consumed via `src/services/api/index.ts`.

| Service | Method | Endpoint | Query / Body | Returns |
|---|---|---|---|---|
| `dashboardService` | `getSummary` | `GET /dashboard/summary` | `?branchId` | `DashboardSummary` |
| `propertiesService` | `list` | `GET /properties` | `?branchId` | `Property[]` |
| `propertiesService` | `getById` | `GET /properties/:id` | — | `Property` |
| `propertiesService` | `create` | `POST /properties` | `Omit<Property, "id" \| "code" \| ...>` | `Property` |
| `propertiesService` | `update` | `PATCH /properties/:id` | `Partial<Property>` | `Property` |
| `unitsService` | `list` | `GET /units` | `?branchId&propertyId` | `Unit[]` |
| `unitsService` | `create` | `POST /units` | `Omit<Unit, "id">` | `Unit` |
| `unitsService` | `update` | `PATCH /units/:id` | `Partial<Unit>` | `Unit` |
| `tenantsService` | `list` | `GET /tenants` | `?branchId` | `Tenant[]` |
| `tenantsService` | `create` | `POST /tenants` | `Omit<Tenant, "id" \| "code">` | `Tenant` |
| `leasesService` | `list` | `GET /leases` | `?branchId&propertyId` | `LeaseRecord[]` |
| `leasesService` | `create` | `POST /leases` | `Omit<LeaseRecord, "id" \| "leaseNumber">` | `LeaseRecord` |
| `landlordsService` | `list` | `GET /landlords` | `?branchId` | `Landlord[]` |
| `landlordsService` | `create` | `POST /landlords` | `Omit<Landlord, "id" \| "code">` | `Landlord` |
| `maintenanceService` | `list` | `GET /maintenance/jobs` | `?branchId&propertyId` | `MaintenanceJob[]` |
| `maintenanceService` | `create` | `POST /maintenance/jobs` | `Omit<MaintenanceJob, "id" \| "jobNumber">` | `MaintenanceJob` |
| `maintenanceService` | `updateStatus` | `PATCH /maintenance/jobs/:id/status` | `{ status }` | `MaintenanceJob` |
| `inspectionsService` | `list` | `GET /inspections` | `?branchId&propertyId` | `Inspection[]` |
| `inspectionsService` | `create` | `POST /inspections` | `Omit<Inspection, "id" \| "reference">` | `Inspection` |
| `inspectionsService` | `updateStatus` | `PATCH /inspections/:id/status` | `{ status }` | `Inspection` |
| `keysService` | `list` | `GET /keys` | `?branchId&propertyId` | `KeyRecord[]` |
| `keysService` | `signOut` | `POST /keys/:id/sign-out` | `{ holderName, holderRole, dueBackAt }` | `KeyRecord` |
| `keysService` | `returnKey` | `POST /keys/:id/return` | — | `KeyRecord` |
| `complianceService` | `list` | `GET /compliance` | `?branchId&propertyId` | `ComplianceItem[]` |
| `complianceService` | `create` | `POST /compliance` | `Omit<ComplianceItem, "id">` | `ComplianceItem` |
| `financeService` | `listRentIncome` | `GET /finance/rent-income` | `?branchId&propertyId` | `RentIncomeRecord[]` |
| `financeService` | `recordPayment` | `POST /finance/rent-income/:id/payments` | `{ amountPaid }` | `RentIncomeRecord` |
| `financeService` | `listPayouts` | `GET /finance/payouts` | `?branchId` | `LandlordPayout[]` |
| `financeService` | `updatePayoutStatus` | `PATCH /finance/payouts/:id/status` | `{ status }` | `LandlordPayout` |
| `financeService` | `listExpenses` | `GET /finance/expenses` | `?branchId&propertyId` | `ExpenseRecord[]` |
| `financeService` | `createExpense` | `POST /finance/expenses` | `Omit<ExpenseRecord, "id" \| "reference">` | `ExpenseRecord` |
| `financeService` | `listContractors` | `GET /contractors` | — | `Contractor[]` |
| `financeService` | `createContractor` | `POST /contractors` | `Omit<Contractor, "id" \| "code">` | `Contractor` |
| `filesService` | `list` | `GET /files` | `?branchId&propertyId` | `DocumentFile[]` |
| `filesService` | `upload` | `POST /files` | `FormData` / metadata | `DocumentFile` |
| `filesService` | `remove` | `DELETE /files/:id` | — | `204 No Content` |
| `notificationsService` | `list` | `GET /notifications` | — | `NotificationItem[]` |
| `notificationsService` | `markRead` | `POST /notifications/:id/read` | — | `NotificationItem[]` |
| `notificationsService` | `markAllRead` | `POST /notifications/read-all` | — | `NotificationItem[]` |
| `adminService` | `listBranches` | `GET /admin/branches` | — | `Branch[]` |
| `adminService` | `createBranch` | `POST /admin/branches` | `Omit<Branch, "id">` | `Branch` |
| `adminService` | `listEmployees` | `GET /admin/employees` | `?branchId` | `Employee[]` |
| `adminService` | `createEmployee` | `POST /admin/employees` | `Omit<Employee, "id" \| "employeeCode">` | `Employee` |
| `adminService` | `getSettings` | `GET /admin/settings` | — | `SystemSettings` |
| `adminService` | `updateSettings` | `PATCH /admin/settings` | `Partial<SystemSettings>` | `SystemSettings` |

## 4. Roles Supported

Defined in `src/config/permissions.ts`:

- `director` — Director
- `branch_manager` — Branch Manager
- `compliance_officer` — Compliance Officer
- `property_officer` — Property Officer
- `finance_accountant` — Finance / Accountant
- `maintenance_coordinator` — Maintenance Coordinator
- `hr` — HR

## 5. Error Handling Convention

`src/lib/api-client.ts` throws `ApiError(message, status, details)` on non-2xx responses. Components display inline `ErrorState` components with retry hooks or toast feedback via `sonner`.
