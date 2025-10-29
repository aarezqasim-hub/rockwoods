import { UserRole } from "@/src/types";

export const ROLES: Record<UserRole, UserRole> = {
  STUDENT: "STUDENT",
  TEACHER: "TEACHER", 
  ADMIN: "ADMIN"
};

export function getUserRole(): UserRole {
  // For now, return a default role. This will be integrated with Clerk later
  return "STUDENT";
}

export function hasPermission(userRole: UserRole, requiredRole: UserRole): boolean {
  const roleHierarchy = {
    STUDENT: 1,
    TEACHER: 2,
    ADMIN: 3
  };
  
  return roleHierarchy[userRole] >= roleHierarchy[requiredRole];
}

export function isAuthorized(userRole: UserRole, allowedRoles: UserRole[]): boolean {
  return allowedRoles.includes(userRole);
}