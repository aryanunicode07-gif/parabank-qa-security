class LoginPage {
  constructor(page) {
    this.page = page;
    this.usernameInput = page.locator('input[name="username"]');
    this.passwordInput = page.locator('input[name="password"]');
    this.loginButton = page.locator('input[value="Log In"]');
    this.errorHeading = page.locator('h1.title');
    this.errorMessage = page.locator('.error');
    this.logoutLink = page.getByRole('link', { name: 'Log Out' });
  }

  async goto() {
    await this.page.goto('index.htm', { waitUntil: 'domcontentloaded' });
  }

  async login(username, password) {
    await this.usernameInput.fill(username);
    await this.passwordInput.fill(password);
    await this.loginButton.click();
    await this.page.waitForLoadState('domcontentloaded');
  }

  async logout() {
    await this.logoutLink.click();
    await this.page.waitForLoadState('domcontentloaded');
  }

  async registerNewUser(user, uniqueUsername) {
    await this.page.goto('register.htm', { waitUntil: 'domcontentloaded' });
    await this.page.locator('#customer\\.firstName').fill(user.firstName);
    await this.page.locator('#customer\\.lastName').fill(user.lastName);
    await this.page.locator('#customer\\.address\\.street').fill(user.street);
    await this.page.locator('#customer\\.address\\.city').fill(user.city);
    await this.page.locator('#customer\\.address\\.state').fill(user.state);
    await this.page.locator('#customer\\.address\\.zipCode').fill(user.zipCode);
    await this.page.locator('#customer\\.phoneNumber').fill(user.phoneNumber);
    await this.page.locator('#customer\\.ssn').fill(user.ssn);
    await this.page.locator('#customer\\.username').fill(uniqueUsername);
    await this.page.locator('#customer\\.password').fill(user.password);
    await this.page.locator('#repeatedPassword').fill(user.password);
    await this.page.locator('input[type="submit"][value="Register"]').click();
    await this.page.waitForLoadState('domcontentloaded');
  }
}

module.exports = { LoginPage };