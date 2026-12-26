package vn.thithu9plus.auth.user;

public enum UserStatus {
    ACTIVE,
    /** Until a set time; after it the account is active again by itself. */
    SUSPENDED,
    /** Until an administrator opens it. */
    LOCKED
}
