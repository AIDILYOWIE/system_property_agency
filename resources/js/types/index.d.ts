export interface AssigneeInfo {
    id: string;
    name: string;
}

export interface AssigneeOption extends AssigneeInfo {
    role_name?: string | null;
}

export interface UserRoleInfo {
    id: number;
    name: string;
    data_scope: 'all_data' | 'assigned_only';
    is_system: boolean;
}

export interface User {
    id: string;
    name: string;
    email: string;
    phone?: string | null;
    status?: 'active' | 'suspended';
    role_id?: number | null;
    email_verified_at?: string | null;
    role?: UserRoleInfo | null;
    is_super_admin?: boolean;
    data_scope?: 'all_data' | 'assigned_only';
    permissions?: Record<string, boolean>;
}

export type PageProps<
    T extends Record<string, unknown> = Record<string, unknown>,
> = T & {
    auth: {
        user: User;
    };
    flash?: {
        success?: string | null;
        error?: string | null;
    };
};
