# User Roles & Permissions

## Overview
The Vehicle Threat Analysis System implements a role-based access control (RBAC) system with four distinct user roles. Each role has specific permissions and capabilities within the platform.

## User Roles

### 1. Super Admin
**Role Code**: `super_admin`

**Description**: Full system access with unrestricted permissions. Super Admins can manage all aspects of the platform including users, subscriptions, pricing plans, and system configuration.

**Permissions**:
- ✅ Full access to all features
- ✅ Manage all users and assign roles
- ✅ Create, update, and delete subscription plans
- ✅ View and manage all subscriptions
- ✅ Access all video analyses from any user
- ✅ Configure system settings
- ✅ Promote/demote administrators
- ✅ Access admin dashboard

**Default Account**:
- **Email**: alexander.miranda@noxmon.com
- **Password**: Password123@
- **Created via**: `server/createSuperAdmin.ts`

---

### 2. Administrator
**Role Code**: `administrator`

**Description**: System administrators with elevated permissions for user and content management. Administrators can manage users and subscriptions but cannot modify pricing plans or promote other users to administrator roles.

**Permissions**:
- ✅ View and manage users (except Super Admins)
- ✅ View all subscriptions
- ✅ Access all video analyses
- ✅ View pricing plans (read-only)
- ✅ Access admin dashboard
- ✅ Monitor system analytics
- ❌ Cannot create or modify pricing plans
- ❌ Cannot assign admin/super admin roles
- ❌ Cannot delete Super Admin accounts

**Use Case**: Site administrators who manage day-to-day operations without access to critical system configuration.

---

### 3. Threat Analyst
**Role Code**: `threat_analyst`

**Description**: Security professionals focused on analyzing threat data and generating reports. Threat Analysts have enhanced access to analysis tools and can view aggregated threat intelligence.

**Permissions**:
- ✅ Upload and analyze videos (subject to subscription limits)
- ✅ Access all their own analyses
- ✅ Generate PDF reports
- ✅ View threat analysis dashboards
- ✅ Access advanced analysis features
- ✅ Export analysis data
- ❌ Cannot access admin dashboard
- ❌ Cannot manage other users
- ❌ Cannot view other users' analyses

**Use Case**: Security analysts, investigators, and law enforcement personnel who need advanced analysis capabilities.

---

### 4. User (Standard)
**Role Code**: `user`

**Description**: Standard user account with basic access to upload videos and view their own analyses. Subject to subscription plan limits.

**Permissions**:
- ✅ Upload videos (within subscription limits)
- ✅ View own video analyses
- ✅ Generate PDF reports for own analyses
- ✅ Manage own subscription
- ✅ View usage statistics
- ❌ Cannot access admin features
- ❌ Cannot view other users' data
- ❌ Cannot manage users or plans

**Use Case**: Individual users, small business owners, and customers with basic threat analysis needs.

---

## Authentication Methods

### Replit Auth (OAuth)
- Supports Google, GitHub, and email/password login
- Recommended for new user signups
- Automatic user record creation
- Default role: `user`

### Local Authentication
- Email and password-based login
- Used for admin accounts and internal users
- Requires manual account creation
- Supports all roles

---

## Role Assignment

### How to Assign Roles

**Via Database** (Super Admin only):
```sql
UPDATE users SET role = 'administrator' WHERE email = 'user@example.com';
```

**Via Admin Dashboard** (Coming Soon):
- Navigate to Admin Dashboard → Users
- Select user and choose role from dropdown
- Save changes

### Role Hierarchy
```
Super Admin (highest)
    ↓
Administrator
    ↓
Threat Analyst
    ↓
User (lowest)
```

---

## Backend Implementation

### Middleware Functions
Located in `server/localAuth.ts`:

- `hasRole(...roles)` - Check if user has any of the specified roles
- `isSuperAdmin` - Restrict to Super Admin only
- `isAdministrator` - Allow Administrator and Super Admin
- `isThreatAnalyst` - Allow Threat Analyst, Administrator, and Super Admin

### Example Usage
```typescript
// Super Admin only endpoint
app.post("/api/admin/create-plan", isSuperAdmin, async (req, res) => {
  // Only Super Admins can create pricing plans
});

// Administrator and above
app.get("/api/admin/users", isAdministrator, async (req, res) => {
  // Administrators and Super Admins can view users
});

// Threat Analyst and above
app.get("/api/analyses/advanced", isThreatAnalyst, async (req, res) => {
  // Threat Analysts and above can access advanced features
});
```

---

## Security Considerations

1. **Password Requirements** (for local auth):
   - Minimum 8 characters
   - Must contain uppercase and lowercase letters
   - Must contain numbers
   - Must contain special characters

2. **Session Management**:
   - Sessions stored in PostgreSQL
   - Automatic session expiration
   - Secure cookie configuration

3. **Role Protection**:
   - Roles cannot be self-assigned
   - Only Super Admins can promote to Administrator
   - Role changes are logged in database

---

## Future Enhancements

- [ ] Role-based UI customization
- [ ] Custom permission sets
- [ ] Audit logging for role changes
- [ ] Multi-factor authentication for admin roles
- [ ] Role-based API rate limiting
- [ ] Team/organization management

---

## Support

For role-related issues or access requests, contact the Super Admin at alexander.miranda@noxmon.com.
