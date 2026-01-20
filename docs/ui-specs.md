# Note Me — Mobile App UI Specifications

## 1. Overview

**Target Audience**: AI / LLM Agents building the mobile application.
**Project Goal**: Create a native mobile companion app for "Note Me" (a personal subscription and document manager). The app must strictly adhere to the existing web application's design language (`specs/prd.md`) but adapt it for mobile-first patterns (iOS/Android).
**Tech Stack Assumption**: React Native (Expo) or Flutter, but specifications are framework-agnostic.

---

## 2. Design System

### 2.1 Color Palette

Derived from `src/app/globals.css`. Use these tokens strictly.

| Token           | Role            | HSL Value                | Hex Approx | Usage                                         |
| --------------- | --------------- | ------------------------ | ---------- | --------------------------------------------- |
| **Primary**     | Brand / Actions | `hsl(175 77% 31%)`       | `#118C83`  | Buttons, Active Tab, Highlights               |
| **Secondary**   | Backgrounds     | `hsl(210 20% 98%)`       | `#F8FAFC`  | App Background (Light)                        |
| **Sidebar/Nav** | Navigation      | `hsl(222 47% 11%)`       | `#0F172A`  | Bottom Tab Bar, Header backgrounds (optional) |
| **Danger**      | Urgent/Expired  | `hsl(0 84.2% 60.2%)`     | `#EF4444`  | "Expired", "Delete" actions                   |
| **Warning**     | Attention       | `hsl(38 92% 50%)`        | `#F59E0B`  | "Due Soon" (< 30 days)                        |
| **Success**     | Good Status     | `hsl(142.1 76.2% 36.3%)` | `#10B981`  | "Safe" (> 30 days)                            |
| **Surface**     | Cards           | `hsl(0 0% 100%)`         | `#FFFFFF`  | Card backgrounds                              |

_Dark Mode Support_: Required. Invert Surfaces (White -> `#1E293B`), Backgrounds (Light Gray -> `#0F172A`), but keep Semantic colors (Danger/Warning/Success) vibrant.

### 2.2 Typography

- **Font Family**: System Default (San Francisco on iOS, Roboto on Android) or `Geist Sans` if custom font embedding is desired.
- **Hierarchy**:
  - **H1 (Screen Title)**: 28px/34px, Bold
  - **H2 (Section Header)**: 20px/24px, SemiBold
  - **H3 (Card Title)**: 16px/20px, Medium
  - **Body**: 16px/24px, Regular
  - **Caption**: 12px/16px, Regular, Muted Color

### 2.3 Shapes & Spacing

- **Radius**: `12px` (matches web `--radius: 0.75rem`). Use on Cards, Buttons, Inputs.
- **Padding**: Standard container padding `16px`. Card internal padding `16px`.
- **Icons**: Lucide React / Lucide React Native.

---

## 3. Navigation Strategy

**Structure**: Bottom Tab Navigation (Standard Mobile Pattern).
Avoid the Web Sidebar pattern to maximize screen real estate.

**Tabs**:

1.  **Dashboard** (Home Icon): Overview and quick status.
2.  **Subscriptions** (Credit Card Icon): List of active subscriptions.
3.  **Documents** (File Text Icon): List of personal documents.
4.  **Settings** (Settings Icon): Profile, App preferences.

**Global Actions**:

- **FAB (Floating Action Button)**: "Plus" icon in bottom right (or center of tab bar) to quickly Add Subscription or Document.

---

## 4. Screen Specifications

### 4.1 Authentication (Stack)

**Login / Register Screens**:

- **Layout**: Clean, centered content. Logo at top (Teal branding).
- **Form**: Email & Password inputs.
- **Actions**:
  - Primary Button: "Sign In" / "Register" (Full width, Teal background).
  - Secondary Link: "Forgot Password?", "Don't have an account?".
- **Feedback**: Show toast notifications on error.

### 4.2 Dashboard (Tab 1)

**Header**:

- Left: "Good Morning, [Name]"
- Right: Notification Bell (with red badge if unread).

**Widgets (Vertical Scroll)**:

1.  **Status/Urgency Summary** (Horizontal Cards or Grid):
    - "Upcoming": Count of items due < 7 days (Red).
    - "Action Needed": Count of items due < 30 days (Yellow).
2.  **Financial Overview** (Card):
    - "Monthly Spend": Large text (e.g., "$120.50").
    - "Yearly Projected": Smaller text (Muted).
3.  **Upcoming Events** (List):
    - Section Title: "Next 7 Days" or "Coming Up".
    - Items: Compact list rows. Icon | Name | Due Date (colored by urgency).

### 4.3 Subscriptions List (Tab 2)

**Header**:

- Title: "Subscriptions"
- Right Action: Filter/Sort Icon.

**List View**:

- **Search Bar**: Sticky at top "Search subscriptions...".
- **Items (Card Style)**:
  - **Icon**: Service logo or Initial (Circle bg).
  - **Main**: Service Name (e.g., "Netflix").
  - **Sub**: Billing Cycle (e.g., "Monthly").
  - **Right**: Amount (e.g., "$15.99") + Status Dot (Green/Yellow/Red).
- **Swipe Actions** (Optional): Swipe left to Archive/Delete.

### 4.4 Documents List (Tab 3)

**Header**:

- Title: "Documents"
- Right Action: Filter Icon (Passport, Visa, etc.).

**List View**:

- **Items (Card Style)**:
  - **Visual**: Document Icon (e.g., Passport style).
  - **Main**: Name (e.g., "International Passport").
  - **Sub**: "Expires: 12 Jan 2028".
  - **Status**: Colored border or badge if expiring soon.

### 4.5 Detail Screens (Generic for Sub/Doc)

**Navigation**: Pushed on top of Tab Stack. Back button top left.
**Header**:

- Title: Item Name.
- Right Action: "Edit" (Pencil) icon.

**Content**:

- **Hero Section**: Large Icon, Name, Key Date (Next Payment / Expiry).
- **Status Banner**: Full-width colored strip if urgency is high (e.g., "Expires in 5 days!").
- **Info Grid**: Two-column grid for details (Number, Type, Cycle, Currency).
- **Notes**: Text block with lighter background.
- **Reminders**: List of active reminders for this item.

### 4.6 Add / Edit Forms (Modal)

**Presentation**: Full-screen Modal (slide up).
**Structure**:

- **Top**: "New Subscription" title + "Cancel" (Left) + "Save" (Right - Disabled if invalid).
- **Fields**:
  - **Name**: Text Input.
  - **Amount & Currency**: Row with Input and Picker.
  - **Date**: Native Date Picker (iOS Wheel / Android Calendar).
  - **Cycle/Type**: Select/Dropdown.
  - **Category**: Horizontal scrolling chips or Searchable Select.
  - **Reminders**: "Add Reminder" button -> adds a row to configure time.

---

## 5. Mobile-Specific Interactions

- **Pull-to-Refresh**: Implement on all list views to reload data from API.
- **Haptic Feedback**: On "Save", "Delete", and "Error" states.
- **Keyboard Handling**: Use `KeyboardAvoidingView` implies forms must scroll.
- **Loading Skeleton**: Use shimmer effect for cards while fetching data.

## 6. Implementation Notes for AI

- **API Integration**: Use existing endpoints `/api/subscriptions`, `/api/documents`. Authenticate via JWT (pass `Authorization: Bearer <token>`).
- **Icons**: Use generic Lucide icons that map to the web version.
- **Date Handling**: Use strict date parsing (e.g., `date-fns`) to match server ISO strings.
