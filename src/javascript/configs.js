// Centralized configuration for authentication-related constants and messages.

// API endpoints for authentication actions.
export const AUTH_ENDPOINTS = {
  login: '/api/login',
  register: '/api/register',
}

// Messages to be called
export const AUTH_MESSAGES = {
  methodNotAllowed: 'Method Not Allowed',
  requiredCredentials: 'Email and password are required',
  invalidEmailFormat: 'Please enter a valid email address',
  invalidEmailOrPassword: 'Invalid email or password',
  emailAlreadyExists: 'Email already exists',
  userCreated: 'User created successfully',
  loginSuccessful: 'Login successful',
  registerFailed: 'Failed to create user',
  validateLoginFailed: 'Failed to validate login',
  saveUserFailed: 'Failed to save user',
  networkError: 'Network error. Please check your connection and try again.',
  genericWaitMessage: 'Too many attempts. Please wait before trying again.',
  passwordMinLength: (minLength) => `Password must be at least ${minLength} characters long`,
  
  // Lock control messages
  attemptsLeftBeforeIpLock: (attemptsLeft) =>
    `Invalid email or password. ${attemptsLeft} attempt(s) left before IP lock.`,
  tooManyAttemptsByIp: (remainingSeconds) =>
    `Too many failed attempts from this IP. Try again in ${remainingSeconds} second(s).`,
  ipLockedFor: (lockSeconds) => 
    `Invalid email or password. IP locked for ${lockSeconds} second(s).`,
 attemptsLeftBeforeLock: (baseMessage, attemptsLeft) =>
    `${baseMessage}. ${attemptsLeft} attempt(s) left before lock.`,
  nextAttemptTriggersLock: (baseMessage) => 
    `${baseMessage}. Next failed attempt will trigger a lock.`,
  lockedForSeconds: (baseMessage, lockSeconds) => 
    `${baseMessage}. Locked for ${lockSeconds} second(s).`,
 
}

// Regex rules for validating email format.
export const EMAIL_RULES = {
  regex: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, // letters/numbers before @, then a domain with at least one dot
}

// Configuration for progressive lockout after failed login attempts.
export const LOGIN_LOCK_RULES = {
  freeAttempts: 3,
  baseLockSeconds: 5,
  maxLockSeconds: 20,
}

// Password validation rules.
export const PASSWORD_RULES = {
  minLength: 8,
}

// IP rules for simulating different client IPs and handling login attempts by IP.
export const IP_RULES = {
  testIpHeader: 'x-test-ip',
  forwardedForHeader: 'x-forwarded-for',
  simulatedIps: ['10.0.0.11', '10.0.0.22', '11.11.11.11'],
}
