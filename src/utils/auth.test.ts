import test from 'node:test';
import assert from 'node:assert/strict';
import {
  validateEmail,
  validatePhilippinePhone,
  validateLoginForm,
  validateRegistrationForm,
  authenticateUser,
  registerResident,
  isAutoStartRequested,
  DEMO_USERS,
} from './auth';

test('validateEmail correctly checks valid and invalid emails', () => {
  assert.equal(validateEmail('kusainmatt@gmail.com'), true);
  assert.equal(validateEmail('mdrrmo.montalban@rodriguez.gov.ph'), true);
  assert.equal(validateEmail('invalid-email'), false);
  assert.equal(validateEmail(''), false);
  assert.equal(validateEmail('missing@domain'), false);
});

test('validatePhilippinePhone correctly recognizes local mobile numbers', () => {
  assert.equal(validatePhilippinePhone('09175554921'), true);
  assert.equal(validatePhilippinePhone('+639175554921'), true);
  assert.equal(validatePhilippinePhone('0918 123 4567'), true);
  assert.equal(validatePhilippinePhone('12345'), false);
  assert.equal(validatePhilippinePhone('0289110000'), false); // landline
});

test('validateLoginForm rejects empty inputs and short passwords', () => {
  const emptyId = validateLoginForm('', 'secret123');
  assert.equal(emptyId.isValid, false);

  const shortPass = validateLoginForm('kusainmatt@gmail.com', '12');
  assert.equal(shortPass.isValid, false);

  const valid = validateLoginForm('kusainmatt@gmail.com', 'pass1234');
  assert.equal(valid.isValid, true);
});

test('validateRegistrationForm enforces full name, barangay, and matching passwords', () => {
  const invalid = validateRegistrationForm({
    name: 'Jo',
    email: 'bad-email',
    phone: '123',
    barangay: '',
    password: '123',
    confirmPassword: '456',
  });
  assert.equal(invalid.isValid, false);
  assert.ok(invalid.errors.name);
  assert.ok(invalid.errors.email);
  assert.ok(invalid.errors.phone);
  assert.ok(invalid.errors.barangay);
  assert.ok(invalid.errors.password);

  const valid = validateRegistrationForm({
    name: 'Maria Santos',
    email: 'maria.santos@gmail.com',
    phone: '09171234567',
    barangay: 'Barangay San Jose',
    password: 'password123',
    confirmPassword: 'password123',
  });
  assert.equal(valid.isValid, true);
});

test('authenticateUser resolves demo resident and staff profiles', () => {
  const res = authenticateUser('kusainmatt@gmail.com', 'demo123', 'citizen');
  assert.equal(res.success, true);
  assert.equal(res.user?.name, DEMO_USERS.resident.name);
  assert.equal(res.user?.role, 'citizen');

  const staff = authenticateUser('MDRRMO-DISP-08', 'demo123', 'admin');
  assert.equal(staff.success, true);
  assert.equal(staff.user?.staffId, 'MDRRMO-DISP-08');
  assert.equal(staff.user?.role, 'admin');
});

test('registerResident creates new citizen user object', () => {
  const res = registerResident({
    name: 'Jerome Tugadi',
    email: 'jerome.tugadi@gmail.com',
    phone: '09201112233',
    barangay: 'Barangay Balite',
    password: 'securepassword',
    confirmPassword: 'securepassword',
  });
  assert.equal(res.success, true);
  assert.equal(res.user?.name, 'Jerome Tugadi');
  assert.equal(res.user?.barangay, 'Barangay Balite');
  assert.equal(res.user?.role, 'citizen');
});

test('isAutoStartRequested detects autostart parameter', () => {
  assert.equal(isAutoStartRequested('?autostart=1'), true);
  assert.equal(isAutoStartRequested('?role=citizen&autostart=1'), true);
  assert.equal(isAutoStartRequested('?autostart=0'), false);
  assert.equal(isAutoStartRequested(''), false);
});
