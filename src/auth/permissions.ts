/** Keep in sync with Adveshta.Api/Setup/Permissions.cs. */
export const PERMISSIONS = {
  employee: {
    view: 'employee.view',
    create: 'employee.create',
    update: 'employee.update',
    delete: 'employee.delete',
  },
  role: { view: 'role.view', manage: 'role.manage' },
  organization: { view: 'organization.view', update: 'organization.update' },
} as const
