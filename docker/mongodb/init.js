const admin = db.getSiblingDB('admin');
const user = process.env.MONGO_INITDB_ROOT_USERNAME;
const pwd = process.env.MONGO_INITDB_ROOT_PASSWORD;

try {
  admin.auth(user, pwd);
} catch (error) {
  if (error.code !== 18) throw error;
  // Em volumes sem usuários, o MongoDB aceita a criação local do primeiro administrador.
  admin.createUser({ user, pwd, roles: [{ role: 'root', db: 'admin' }] });
  admin.auth(user, pwd);
}

const database = db.getSiblingDB(process.env.MONGO_INITDB_DATABASE);
const appUser = process.env.MONGO_APP_USERNAME;
if (!database.getUser(appUser)) {
  database.createUser({
    user: appUser,
    pwd: process.env.MONGO_APP_PASSWORD,
    roles: [{ role: 'readWrite', db: database.getName() }],
  });
}
