<div align="center">
  <img src="public/images/logo.png" alt="Hostribe Logo" width="112" />
  <h1>HOSTRIBE</h1>
  <p><strong>Shared expenses. Clear balances. Fair settlements.</strong></p>
  <p>A simple, modern, and reliable group expense splitter built with plain Web Technologies.</p>

  <p>
    <img src="https://img.shields.io/badge/PHP-8.x-777BB4?style=for-the-badge&logo=php&logoColor=white" alt="PHP" />
    <img src="https://img.shields.io/badge/MySQL-8.x-4479A1?style=for-the-badge&logo=mysql&logoColor=white" alt="MySQL" />
    <img src="https://img.shields.io/badge/HTML5-Structure-E34F26?style=for-the-badge&logo=html5&logoColor=white" alt="HTML5" />
    <img src="https://img.shields.io/badge/CSS3-Flexbox%20%26%20Grid-1572B6?style=for-the-badge&logo=css3&logoColor=white" alt="CSS3" />
    <img src="https://img.shields.io/badge/JavaScript-Vanilla%20ES6-F7DF1E?style=for-the-badge&logo=javascript&logoColor=222222" alt="JavaScript" />
    <img src="https://img.shields.io/badge/Apache-Web%20Server-D22128?style=for-the-badge&logo=apache&logoColor=white" alt="Apache" />
  </p>
</div>

---

## 📌 Table of Contents

- [About Hostribe](#-about-hostribe)
- [Key Features](#-key-features)
- [How It Works](#-how-it-works)
- [Settlement Algorithm Example](#-settlement-algorithm-example)
- [Technology Stack](#-technology-stack)
- [System Architecture](#-system-architecture)
- [Project Structure](#-project-structure)
- [Database Schema](#-database-schema)
- [REST API Reference](#-rest-api-reference)
- [Installation & Setup](#-installation--setup)
- [Security Features](#-security-features)
- [License](#-license)

---

## 📖 About Hostribe

**Hostribe** is a collaborative expense-sharing and debt-settlement web application designed to eliminate the confusion of shared finances. Whether organizing room expenses with flatmates, going on a vacation with friends, dining out, or managing club activities, Hostribe provides a transparent way to record expenses, calculate net balances, and minimize the total transactions required to settle up.

Built as a lightweight, framework-free web project, Hostribe emphasizes speed, clean code separation, security, and an intuitive user interface without bloated client-side dependencies.

---

## ✨ Key Features

<table>
  <tr>
    <td width="50%">
      <h3>👥 Group Management</h3>
      Create and organize custom groups (e.g., trips, apartments, projects). Add members, view member rosters, and manage group memberships.
    </td>
    <td width="50%">
      <h3>✉️ Invitation System</h3>
      Invite friends directly using their registered email address. Users receive incoming invitation alerts on their dashboard with <em>Accept</em> or <em>Ignore</em> options.
    </td>
  </tr>
  <tr>
    <td>
      <h3>💸 Flexible Expense Splitting</h3>
      Record expenses with two splitting modes:
      <ul>
        <li><strong>EQUAL</strong>: Evenly divides expenses across chosen participants.</li>
        <li><strong>EXACT</strong>: Assigns custom decimal share amounts with client &amp; server sum validations.</li>
      </ul>
    </td>
    <td>
      <h3>⚖️ Real-Time Net Balances</h3>
      Hostribe tracks total paid, total share owed, and payments made or received, maintaining an exact ledger of each member's net position.
    </td>
  </tr>
  <tr>
    <td>
      <h3>🔄 Debt Simplifier</h3>
      Utilizes a greedy debt-simplification algorithm that minimizes the number of direct settlement payments needed to clear all group liabilities.
    </td>
    <td>
      <h3>🤝 Settlement Tracking</h3>
      Record direct peer-to-peer payments between members. Completed settlements instantly update the group's net balances.
    </td>
  </tr>
  <tr>
    <td>
      <h3>📊 Unified User Dashboard</h3>
      Centralized overview showing overall net balance (owe / owed), total active groups, pending invitations, and quick navigation to all workspaces.
    </td>
    <td>
      <h3>🔐 Account &amp; Profile Security</h3>
      Secure user authentication (signup, login, session persistence, profile update, and direct password reset) with secure password hashing.
    </td>
  </tr>
</table>

---

## 🚀 How It Works

```
 ┌───────────────┐      ┌────────────────┐      ┌────────────────┐      ┌────────────────┐
 │ 1. Create     │      │ 2. Invite      │      │ 3. Record      │      │ 4. Settle      │
 │    Group      │ ───► │    Friends     │ ───► │    Expenses    │ ───► │    Debts       │
 │ Name & setup  │      │ By email alert │      │ Equal or Exact │      │ Minimal steps  │
 └───────────────┘      └────────────────┘      └────────────────┘      └────────────────┘
```

1. **Create a Group**: Set up a group for your apartment, trip, or event.
2. **Invite Members**: Invite users via email; they accept the invite directly from their dashboard.
3. **Log Expenses**: Specify who paid, the amount, date, description, and choose which members split the bill.
4. **View Who Owes Whom**: The system automatically computes net positions and displays simplified settlement paths.
5. **Record Settlements**: Once someone pays their share, record the payment to clear the debt.

---

## 🧮 Settlement Algorithm Example

Suppose three friends go on a trip:

- **Ali** pays **$3,000** for accommodation.
- **Ahmed** pays **$1,500** for food.
- **Hamza** pays **$0**.

**Total Expense**: `$4,500`  
**Equal Share per person (3 members)**: `$1,500`

### Individual Balances

| Member    | Total Paid | Fair Share | Net Balance | Status                |
| :-------- | :--------: | :--------: | :---------: | :-------------------- |
| **Ali**   |   $3,000   |   $1,500   | **+$1,500** | Should receive $1,500 |
| **Ahmed** |   $1,500   |   $1,500   |   **$0**    | Completely settled    |
| **Hamza** |     $0     |   $1,500   | **-$1,500** | Must pay $1,500       |

### Simplified Settlement

Without simplification, Hamza might make multiple payments to various members. Hostribe's algorithm matches the biggest debtor with the biggest creditor:

- **Hamza pays Ali $1,500.**
- **Result**: All debts are settled in **1 single transaction**.

---

## 🛠 Technology Stack

- **Backend**:
  - **PHP 8.x**: RESTful API endpoints, clean procedural routing, native session management.
  - **PDO**: Prepared statements with parameterized queries preventing SQL injection.
- **Database**:
  - **MySQL 8.x / MariaDB**: Fully normalized relational schema with foreign key constraints, `ON DELETE RESTRICT/CASCADE`, indexes, and positive amount check constraints.
- **Frontend**:
  - **HTML5**: Semantic, accessible multi-page structure (`index.html`, `login.html`, `signup.html`, `dashboard.html`, `group.html`, `forgot-password.html`).
  - **CSS3**: Modern layout using CSS Custom Properties (variables), Flexbox, CSS Grid, clean typography, responsive design across mobile, tablet, and desktop.
  - **Vanilla JavaScript (ES6+)**: Zero framework bloat. Modular modules for API communication, state handling, modal lifecycle, and dynamic DOM rendering.
- **Web Server**:
  - **Apache 2.4+**: `mod_rewrite` URL routing and strict directory access control via `.htaccess`.

---

## 🏛 System Architecture

```text
 Browser (Client)
  │
  ├─► Multi-Page Views (HTML5 + CSS3 Flexbox/Grid)
  ├─► Modular JS (app.js, modals.js, auth.js, dashboard.js, expenses.js, group.js, invites.js, profile.js)
  │
  ▼ [Asynchronous JSON HTTP Requests via Fetch API]
 Apache Web Server (VirtualHost / .htaccess)
  │
  ▼ [Route /api/* -> public/api.php]
 PHP Application Layer (api/index.php Router)
  ├── api/auth.php             (Signup, Login, Logout, Session check, Profile)
  ├── api/groups.php           (Group creation, Listing, Details, Leave, Members)
  ├── api/invites.php          (Invitations dispatch, Pending lookup, Respond)
  ├── api/expenses.php         (Expense creation, Equal/Exact splits, Update, Delete)
  ├── api/balances.php         (Net ledger calculation & Debt simplification)
  ├── api/settlements.php      (Settlement payment recording)
  └── api/password_reset.php   (Direct password reset)
  │
  ▼ [PDO MySQL with UTF-8 / Prepared Statements]
 MySQL Database (hostribe)
  ├── users                    (User profiles and hashed credentials)
  ├── groups                   (Group records and ownership)
  ├── group_members            (Membership associations)
  ├── group_invitations        (Status: pending, accepted, ignored)
  ├── expenses                 (Expense records with positive check constraints)
  ├── expense_splits           (Itemized member shares)
  └── settlements              (Recorded peer payments)
```

---

## 📁 Project Structure

```text
hostribe/
├── api/                             # Backend API modules
│   ├── .htaccess                    # Blocks direct HTTP access to API directory
│   ├── auth.php                     # Authentication & user profile controller
│   ├── balances.php                 # Balance aggregation & debt simplification
│   ├── expenses.php                 # Expense creation, splitting, and deletions
│   ├── groups.php                   # Group lifecycle & member management
│   ├── index.php                    # Central API router & request dispatcher
│   ├── invites.php                  # Group invitation endpoints
│   ├── password_reset.php           # Password reset handler
│   └── settlements.php              # Debt settlement payment recording
│
├── config/                          # Application & database configuration
│   ├── .htaccess                    # Blocks direct HTTP access to config files
│   ├── config.php                   # Global constants and local config loader
│   ├── database.php                 # PDO connection factory (prepared statements)
│   ├── local.php.example            # Template for local environment credentials
│   └── session.php                  # Secure session initialization & options
│
├── database/                        # Database schema & structure
│   ├── .htaccess                    # Blocks direct HTTP access to database files
│   └── schema.sql                   # Complete relational database DDL & constraints
│
├── public/                          # Public document root (exposed via Apache)
│   ├── .htaccess                    # Mod_rewrite router (routes /api/* to api.php)
│   ├── api.php                      # Public gateway forwarding to api/index.php
│   ├── dashboard.html               # User dashboard (groups, metrics, invites)
│   ├── favicon.ico                  # Application favicon
│   ├── forgot-password.html         # Self-service password recovery page
│   ├── group.html                   # Group page (expenses & balance tabs)
│   ├── index.html                   # Public landing and marketing page
│   ├── login.html                   # User login page
│   ├── signup.html                  # User registration page
│   ├── css/
│   │   └── style.css                # Application stylesheet (variables, flexbox, layout)
│   ├── images/
│   │   ├── apple-touch-icon.png     # Apple touch icon
│   │   ├── favicon-32x32.png        # 32x32 favicon
│   │   └── logo.png                 # Brand logo image
│   └── js/
│       ├── app.js                   # Base API fetch wrapper, toast notifications, auth check
│       ├── auth.js                  # Login, signup, and reset forms handler
│       ├── dashboard.js             # Dashboard metrics, group cards, invites
│       ├── expenses.js              # Expense modal, split calculation & validation
│       ├── group.js                 # Group details, tabs switcher, members list
│       ├── invites.js               # Invitation modal & invite response actions
│       ├── modals.js                # Modal dialogue controller & lifecycle
│       └── profile.js               # User profile & password update modal
│
├── .gitignore                       # Git ignore rules (protects local.php, logs, OS files)
└── README.md                        # Project documentation
```

---

## 🗄 Database Schema

The database schema is fully defined in [`database/schema.sql`](file:///var/www/hostribe/database/schema.sql).

| Table               | Description                                | Key Constraints                                                                              |
| :------------------ | :----------------------------------------- | :------------------------------------------------------------------------------------------- |
| `users`             | User accounts, credentials, and timestamps | Primary key `id`, unique index on `email`                                                    |
| `groups`            | Expense groups created by users            | Foreign key `created_by` references `users(id)`                                              |
| `group_members`     | Associates users with groups               | Unique key `(group_id, user_id)`, foreign keys to `groups` and `users`                       |
| `group_invitations` | Pending, accepted, or ignored invitations  | Foreign keys to `groups` and `users`, indexed by `(invited_email, status)`                   |
| `expenses`          | Expense records created within groups      | Check `amount > 0`, foreign key to `groups` and `group_members(group_id, paid_by)`           |
| `expense_splits`    | Per-user split distribution of an expense  | Check `amount > 0`, composite unique key `(expense_id, user_id)`, cascades on expense delete |
| `settlements`       | Payments recorded between two members      | Check `amount > 0`, check `payer_id <> payee_id`, foreign keys to members                    |

---

## 🔌 REST API Reference

All requests and responses use `Content-Type: application/json`.

### Authentication & Profile (`/api/auth`)

| Endpoint                   | Method | Description                                           |
| :------------------------- | :----: | :---------------------------------------------------- |
| `/api/auth/signup`         | `POST` | Register a new user (`username`, `email`, `password`) |
| `/api/auth/login`          | `POST` | Authenticate user and initialize session              |
| `/api/auth/me`             | `GET`  | Get current authenticated user session                |
| `/api/auth/update-profile` | `POST` | Update username or change account password            |
| `/api/auth/logout`         | `POST` | Destroy session and log out                           |

### Password Recovery (`/api/password-reset`)

| Endpoint                    | Method | Description                                                |
| :-------------------------- | :----: | :--------------------------------------------------------- |
| `/api/password-reset/reset` | `POST` | Direct password reset with verified email and new password |

### Groups Management (`/api/groups`)

| Endpoint                 | Method | Description                                     |
| :----------------------- | :----: | :---------------------------------------------- |
| `/api/groups/create`     | `POST` | Create a new group (`group_name`)               |
| `/api/groups/{id}`       | `GET`  | Retrieve details of a specific group            |
| `/api/groups/{id}/leave` | `POST` | Leave a group (requires zero unsettled balance) |

### Invitations (`/api/invites`)

| Endpoint                    | Method | Description                                                       |
| :-------------------------- | :----: | :---------------------------------------------------------------- |
| `/api/groups/{id}/invite`   | `POST` | Send an invitation to a registered user by email                  |
| `/api/invites/pending`      | `GET`  | List all pending invitations for the current user                 |
| `/api/invites/{id}/respond` | `POST` | Accept or ignore an invitation (`action: "accept"` or `"ignore"`) |

### Expenses (`/api/expenses`)

| Endpoint                   |  Method  | Description                                                                 |
| :------------------------- | :------: | :-------------------------------------------------------------------------- |
| `/api/expenses/group/{id}` |  `GET`   | Retrieve all expenses and itemized splits for a group                       |
| `/api/expenses/create`     |  `POST`  | Create an expense (`group_id`, `paid_by`, `amount`, `split_type`, `splits`) |
| `/api/expenses/{id}`       |  `PUT`   | Update an existing expense and its split allocations                        |
| `/api/expenses/{id}`       | `DELETE` | Delete an expense (automatically updates balances)                          |

### Balances & Debt Simplification (`/api/balances`)

| Endpoint                            | Method | Description                                             |
| :---------------------------------- | :----: | :------------------------------------------------------ |
| `/api/balances/dashboard`           | `GET`  | Get aggregate user balance across all groups            |
| `/api/balances/group/{id}/balances` | `GET`  | Get group member ledger and simplified settlement graph |

### Settlements (`/api/settlements`)

| Endpoint           | Method | Description                                                                                     |
| :----------------- | :----: | :---------------------------------------------------------------------------------------------- |
| `/api/settlements` | `POST` | Record a direct payment between members (`group_id`, `payer_id`, `payee_id`, `amount`, `notes`) |

---

## 💻 Installation & Setup

### Prerequisites

Ensure the following are installed on your environment:

- **PHP** >= 8.0 with `pdo`, `pdo_mysql`, and `json` extensions.
- **MySQL** >= 8.0 or **MariaDB** >= 10.4.
- **Apache Web Server** with `mod_rewrite` enabled.

---

### Step 1: Clone the Repository

```bash
git clone https://github.com/nabiha-tanveer/hostribe.git /var/www/hostribe
cd /var/www/hostribe
```

---

### Step 2: Initialize Database

Log into MySQL and import the database schema:

```bash
mysql -u root -p < database/schema.sql
```

This creates the `hostribe` database along with all necessary tables, constraints, and indexes.

---

### Step 3: Configure Environment Credentials

Copy the example configuration file:

```bash
cp config/local.php.example config/local.php
```

Edit `config/local.php` with your database credentials:

```php
<?php

return [
    'DB_HOST' => '127.0.0.1',
    'DB_PORT' => '3306',
    'DB_NAME' => 'hostribe',
    'DB_USER' => 'your_database_user',
    'DB_PASS' => 'your_database_password',
];
```

> [!IMPORTANT]
> `config/local.php` is explicitly ignored by `.gitignore` to prevent sensitive credentials from ever being committed to source control.

---

### Step 4: Configure Apache Web Server

Ensure Apache has `mod_rewrite` enabled:

```bash
sudo a2enmod rewrite
```

Create an Apache VirtualHost configuration file (e.g., `/etc/apache2/sites-available/hostribe.conf`):

```apache
<VirtualHost *:80>
    ServerName hostribe.local
    DocumentRoot /var/www/hostribe/public

    <Directory /var/www/hostribe/public>
        Options -Indexes +FollowSymLinks
        AllowOverride All
        Require all granted
    </Directory>

    ErrorLog ${APACHE_LOG_DIR}/hostribe_error.log
    CustomLog ${APACHE_LOG_DIR}/hostribe_access.log combined
</VirtualHost>
```

Enable the site and reload Apache:

```bash
sudo a2ensite hostribe.conf
sudo systemctl reload apache2
```

Map the local domain in your local `/etc/hosts` file:

```text
127.0.0.1 hostribe.local
```

---

### Step 5: Access the Application

Open your browser and navigate to:

```text
http://hostribe.local
```

You can now register a user account, create a group, invite friends, and start splitting expenses!

---

## 🔒 Security Features

- **SQL Injection Prevention**: 100% of database queries use PDO prepared statements with parameter binding; emulation mode is strictly disabled (`PDO::ATTR_EMULATE_PREPARES => false`).
- **Password Security**: Passwords are saved using standard cryptographic one-way hashing via PHP's `password_hash()` with `PASSWORD_DEFAULT`.
- **Directory Protection**: Internal directories (`/api`, `/config`, `/database`) contain `.htaccess` rules (`Require all denied`, `Options -Indexes`) preventing direct HTTP traversal to sensitive files.
- **Session Protection**: Sessions use `httponly` cookie parameters with `samesite=Lax` and custom session storage names.
- **Data Integrity Constraints**: Strict database constraints prevent negative expense amounts, duplicate email registrations, duplicate group memberships, and circular self-settlements (`payer_id <> payee_id`).
- **XSS Mitigation**: Client-side rendering safely uses text content assignment and sanitized string escaping.

---

## 📄 License

This project was developed for educational and semester coursework purposes under the Web Technologies curriculum. Free to use for personal and learning purposes.

<div align="center">
  <sub>Hostribe &bull; Spend together. Stay clear. Settle fairly.</sub>
</div>
