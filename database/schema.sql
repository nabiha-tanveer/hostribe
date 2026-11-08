CREATE DATABASE IF NOT EXISTS hostribe
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE hostribe;

CREATE TABLE IF NOT EXISTS users (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(100) NOT NULL,
    email VARCHAR(191) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uq_users_email (email)
);

CREATE TABLE IF NOT EXISTS `groups` (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    group_name VARCHAR(100) NOT NULL,
    created_by INT UNSIGNED NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    KEY idx_groups_created_by (created_by),
    CONSTRAINT fk_groups_creator
        FOREIGN KEY (created_by) REFERENCES users(id)
        ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS group_members (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    group_id INT UNSIGNED NOT NULL,
    user_id INT UNSIGNED NOT NULL,
    joined_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    left_at DATETIME NULL,
    UNIQUE KEY uq_group_members_group_user (group_id, user_id),
    KEY idx_group_members_user (user_id),
    KEY idx_group_members_group_left (group_id, left_at),
    CONSTRAINT fk_group_members_group
        FOREIGN KEY (group_id) REFERENCES `groups`(id)
        ON DELETE RESTRICT,
    CONSTRAINT fk_group_members_user
        FOREIGN KEY (user_id) REFERENCES users(id)
        ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS group_invitations (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    group_id INT UNSIGNED NOT NULL,
    inviter_id INT UNSIGNED NOT NULL,
    invited_email VARCHAR(191) NOT NULL,
    status ENUM('pending', 'accepted', 'ignored') NOT NULL DEFAULT 'pending',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    responded_at DATETIME NULL,
    KEY idx_invitations_email_status (invited_email, status),
    KEY idx_invitations_group_status (group_id, status),
    KEY idx_invitations_inviter (inviter_id),
    CONSTRAINT fk_invitations_group
        FOREIGN KEY (group_id) REFERENCES `groups`(id)
        ON DELETE RESTRICT,
    CONSTRAINT fk_invitations_inviter
        FOREIGN KEY (inviter_id) REFERENCES users(id)
        ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS expenses (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    group_id INT UNSIGNED NOT NULL,
    paid_by INT UNSIGNED NOT NULL,
    description VARCHAR(255) NOT NULL,
    amount DECIMAL(12, 2) NOT NULL,
    expense_date DATE NOT NULL,
    split_type ENUM('EQUAL', 'EXACT') NOT NULL DEFAULT 'EQUAL',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uq_expenses_id_group (id, group_id),
    KEY idx_expenses_group_date (group_id, expense_date),
    KEY idx_expenses_paid_by (paid_by),
    KEY idx_expenses_group_payer (group_id, paid_by),
    CONSTRAINT chk_expense_amount_positive
        CHECK (amount > 0),
    CONSTRAINT fk_expenses_group
        FOREIGN KEY (group_id) REFERENCES `groups`(id)
        ON DELETE RESTRICT,
    CONSTRAINT fk_expenses_payer_member
        FOREIGN KEY (group_id, paid_by)
        REFERENCES group_members(group_id, user_id)
        ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS expense_splits (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    expense_id INT UNSIGNED NOT NULL,
    group_id INT UNSIGNED NOT NULL,
    user_id INT UNSIGNED NOT NULL,
    amount DECIMAL(12, 2) NOT NULL,
    UNIQUE KEY uq_expense_split_user (expense_id, user_id),
    KEY idx_expense_splits_group_user (group_id, user_id),
    KEY idx_splits_expense_group (expense_id, group_id),
    CONSTRAINT chk_expense_split_amount_positive
        CHECK (amount > 0),
    CONSTRAINT fk_splits_expense_group
        FOREIGN KEY (expense_id, group_id)
        REFERENCES expenses(id, group_id)
        ON DELETE CASCADE,
    CONSTRAINT fk_splits_group_member
        FOREIGN KEY (group_id, user_id)
        REFERENCES group_members(group_id, user_id)
        ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS settlements (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    group_id INT UNSIGNED NOT NULL,
    payer_id INT UNSIGNED NOT NULL,
    payee_id INT UNSIGNED NOT NULL,
    amount DECIMAL(12, 2) NOT NULL,
    notes VARCHAR(255) NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    KEY idx_settlements_group_created (group_id, created_at),
    KEY idx_settlements_payer (group_id, payer_id),
    KEY idx_settlements_payee (group_id, payee_id),
    CONSTRAINT chk_settlement_amount_positive
        CHECK (amount > 0),
    CONSTRAINT chk_settlement_different_users
        CHECK (payer_id <> payee_id),
    CONSTRAINT fk_settlements_group
        FOREIGN KEY (group_id) REFERENCES `groups`(id)
        ON DELETE RESTRICT,
    CONSTRAINT fk_settlements_payer_member
        FOREIGN KEY (group_id, payer_id)
        REFERENCES group_members(group_id, user_id)
        ON DELETE RESTRICT,
    CONSTRAINT fk_settlements_payee_member
        FOREIGN KEY (group_id, payee_id)
        REFERENCES group_members(group_id, user_id)
        ON DELETE RESTRICT
);
