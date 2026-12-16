import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isValidSupabaseAnonKey,
  isValidSupabaseUrl,
  validateSupabaseEnv,
} from './supabaseConfig';
import {
  createStaffSchema,
  customerRegisterSchema,
  forgotPasswordSchema,
  locationSchema,
  loginSchema,
  qrTokenSchema,
  reservationSchema,
  searchSchema,
  signupSchema,
  tableFormSchema,
} from './validation';

test('validateSupabaseEnv flags missing variables accurately', () => {
  const result = validateSupabaseEnv({ url: '', anonKey: '' });
  assert.equal(result.isConfigured, false);
  assert.deepEqual(result.missingVars, ['VITE_SUPABASE_URL', 'VITE_SUPABASE_ANON_KEY']);
  assert.equal(result.issues.length, 2);
});

test('validateSupabaseEnv rejects placeholder values from .env.example', () => {
  const result = validateSupabaseEnv({
    url: 'https://your-project-ref.supabase.co',
    anonKey: 'your-public-supabase-anon-key',
  });
  assert.equal(result.isConfigured, false);
  assert.equal(result.hasValidUrl, false);
  assert.equal(result.hasValidAnonKey, false);
});

test('validateSupabaseEnv accepts valid URL and anon key', () => {
  const url = 'https://restora-prod.supabase.co';
  const anonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.valid_public_anon_key';
  assert.equal(isValidSupabaseUrl(url), true);
  assert.equal(isValidSupabaseAnonKey(anonKey), true);

  const result = validateSupabaseEnv({ url, anonKey });
  assert.equal(result.isConfigured, true);
  assert.deepEqual(result.missingVars, []);
  assert.deepEqual(result.issues, []);
});

test('loginSchema and forgotPasswordSchema validate credentials', () => {
  assert.equal(loginSchema.safeParse({ email: 'bad-email', password: '123' }).success, false);
  assert.equal(
    loginSchema.safeParse({ email: 'diner@restora.app', password: 'Password1' }).success,
    true
  );
  assert.equal(forgotPasswordSchema.safeParse({ email: 'diner@restora.app' }).success, true);
  assert.equal(forgotPasswordSchema.safeParse({ email: 'not-an-email' }).success, false);
});

test('signupSchema enforces password complexity, confirmation match, and omits client-side roles', () => {
  const mismatch = signupSchema.safeParse({
    fullName: 'Maya Lin',
    email: 'maya@restora.app',
    password: 'Password1',
    confirmPassword: 'Password2',
  });
  assert.equal(mismatch.success, false);

  const valid = signupSchema.safeParse({
    fullName: 'Maya Lin',
    email: 'maya@restora.app',
    password: 'Password1',
    confirmPassword: 'Password1',
  });
  assert.equal(valid.success, true);
  if (valid.success) {
    assert.equal('role' in valid.data, false);
  }
});

test('customerRegisterSchema validates mobile number, password complexity, and confirmation', () => {
  const missingPhone = customerRegisterSchema.safeParse({
    fullName: 'Ananya Sharma',
    email: 'ananya@example.com',
    phone: '',
    password: 'Password1',
    confirmPassword: 'Password1',
  });
  assert.equal(missingPhone.success, false);

  const valid = customerRegisterSchema.safeParse({
    fullName: 'Ananya Sharma',
    email: 'ananya@example.com',
    phone: '+91 98201 44120',
    password: 'Password1',
    confirmPassword: 'Password1',
  });
  assert.equal(valid.success, true);
});

test('reservationSchema validates date, time, party size, and table UUID', () => {
  const valid = reservationSchema.safeParse({
    reservationDate: '2026-12-20',
    startTime: '19:30',
    partySize: 4,
    tableId: '11111111-1111-4111-8111-111111111111',
    guestName: 'Jordan Reyes',
    guestEmail: 'jordan@example.com',
    guestPhone: '+14155550101',
    specialRequests: 'Window table if possible',
  });
  assert.equal(valid.success, true);

  const badTable = reservationSchema.safeParse({
    reservationDate: '2026-12-20',
    startTime: '19:30',
    partySize: 4,
    tableId: 'not-a-uuid',
    guestName: 'Jordan Reyes',
    guestEmail: 'jordan@example.com',
  });
  assert.equal(badTable.success, false);
});

test('tableFormSchema, createStaffSchema, locationSchema, searchSchema, and qrTokenSchema validate safely', () => {
  assert.equal(locationSchema.safeParse({ city: 'A' }).success, false);
  assert.equal(locationSchema.safeParse({ city: 'Austin, TX' }).success, true);
  assert.equal(searchSchema.safeParse({ query: 'Wood-fired pizza' }).success, true);
  assert.equal(qrTokenSchema.safeParse('table-01').success, true);
  assert.equal(qrTokenSchema.safeParse('bad token!!').success, false);

  assert.equal(
    tableFormSchema.safeParse({
      table_number: 'T-12',
      section: 'Patio',
      capacity: 6,
      min_party_size: 2,
      status: 'available',
    }).success,
    true
  );

  assert.equal(
    createStaffSchema.safeParse({
      full_name: 'Elena Alvarez',
      email: 'elena@bistro.com',
      password: 'TempPassword1',
      staff_role: 'waiter',
    }).success,
    true
  );
});
