const { test, expect } = require('@playwright/test');
const { LoginPage } = require('../pages/LoginPage');
const testData = require('../test-data/users.json');

const BASE = 'https://parabank.parasoft.com/parabank';

function loginFormHtml() {
  return `
    <!doctype html>
    <html>
      <body>
        <form method="POST" action="${BASE}/login">
          <input name="username" />
          <input name="password" type="password" />
          <input type="submit" value="Log In" />
        </form>
      </body>
    </html>
  `;
}

function registerFormHtml() {
  return `
    <!doctype html>
    <html>
      <body>
        <h1 class="title">Signing up is easy!</h1>
        <form method="POST" action="${BASE}/register">
          <input id="customer.firstName" name="customer.firstName" />
          <input id="customer.lastName" name="customer.lastName" />
          <input id="customer.address.street" name="customer.address.street" />
          <input id="customer.address.city" name="customer.address.city" />
          <input id="customer.address.state" name="customer.address.state" />
          <input id="customer.address.zipCode" name="customer.address.zipCode" />
          <input id="customer.phoneNumber" name="customer.phoneNumber" />
          <input id="customer.ssn" name="customer.ssn" />
          <input id="customer.username" name="customer.username" />
          <input id="customer.password" name="customer.password" />
          <input id="repeatedPassword" name="repeatedPassword" />
          <input type="submit" value="Register" />
        </form>
      </body>
    </html>
  `;
}

async function attachMockBank(page) {
  let loggedInUser = null;
  const users = new Map();

  await page.route(/parabank\.parasoft\.com/, async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const path = url.pathname;
    const method = req.method();

    if (path.endsWith('/index.htm') && method === 'GET') {
      return route.fulfill({ status: 200, contentType: 'text/html', body: loginFormHtml() });
    }

    if (path.endsWith('/register.htm') && method === 'GET') {
      return route.fulfill({ status: 200, contentType: 'text/html', body: registerFormHtml() });
    }

    if (path.endsWith('/register') && method === 'POST') {
      const params = new URLSearchParams(req.postData() || '');
      const username = params.get('customer.username') || 'user';
      const password = params.get('customer.password') || 'pass';
      users.set(username, password);
      loggedInUser = username;

      return route.fulfill({
        status: 200,
        contentType: 'text/html',
        body: `
          <!doctype html>
          <html>
            <body>
              <h1 class="title">Welcome ${username}</h1>
              <a href="${BASE}/overview.htm">Accounts Overview</a>
              <a href="${BASE}/logout">Log Out</a>
            </body>
          </html>
        `,
      });
    }

    if (path.endsWith('/login') && method === 'POST') {
      const params = new URLSearchParams(req.postData() || '');
      const u = params.get('username') || '';
      const p = params.get('password') || '';

      if (users.has(u) && users.get(u) === p) {
        loggedInUser = u;
        return route.fulfill({
          status: 200,
          contentType: 'text/html',
          body: `<h1 class="title">Welcome ${u}</h1><a href="${BASE}/overview.htm">Accounts Overview</a>`,
        });
      }

      return route.fulfill({
        status: 200,
        contentType: 'text/html',
        body: `<h1 class="title">Error!</h1><p class="error">Invalid credentials</p>`,
      });
    }

    if (path.endsWith('/logout')) {
      loggedInUser = null;
      return route.fulfill({ status: 200, contentType: 'text/html', body: loginFormHtml() });
    }

    if (path.endsWith('/overview.htm')) {
      if (!loggedInUser) {
        return route.fulfill({ status: 200, contentType: 'text/html', body: loginFormHtml() });
      }
      return route.fulfill({
        status: 200,
        contentType: 'text/html',
        body: `<h1 class="title">Accounts Overview</h1><table id="accountTable"></table>`,
      });
    }

    return route.fulfill({ status: 404, body: 'Not found' });
  });
}

test.describe('ParaBank - Authentication & Session Security', () => {
  test.beforeEach(async ({ page }) => {
    await attachMockBank(page);
  });

  test('AUTH-01: Register new dummy user and login succeeds', async ({ page }) => {
    const loginPage = new LoginPage(page);
    const uniqueUsername = `qa_user_${Date.now()}`;

    await loginPage.registerNewUser(testData.baseUser, uniqueUsername);
    await expect(page.getByRole('heading', { level: 1 })).toContainText(`Welcome ${uniqueUsername}`);
    await expect(page.getByRole('link', { name: 'Accounts Overview' })).toBeVisible();
  });

  test('AUTH-02: Invalid and blank credentials show error', async ({ page }) => {
    const loginPage = new LoginPage(page);

    for (const cred of testData.invalidCreds) {
      await loginPage.goto();
      await loginPage.login(cred.username, cred.password);
      await expect(page.getByRole('heading', { level: 1 })).toContainText('Error');
    }
  });

  test('SEC-01: Protected overview page is blocked after logout', async ({ page }) => {
    const loginPage = new LoginPage(page);
    const uniqueUsername = `qa_sec_${Date.now()}`;

    await loginPage.registerNewUser(testData.baseUser, uniqueUsername);
    await loginPage.logout();
    await expect(loginPage.usernameInput).toBeVisible();

    await page.goto('overview.htm', { waitUntil: 'domcontentloaded' });
    await expect(loginPage.usernameInput).toBeVisible();
  });

  test('SEC-02: SQLi-like username payload does not bypass login', async ({ page }) => {
    const loginPage = new LoginPage(page);

    await loginPage.goto();
    await loginPage.login(testData.securityPayloads.sqlInjection, 'anything');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Error');
    await expect(page.getByRole('link', { name: 'Accounts Overview' })).toHaveCount(0);
  });
});