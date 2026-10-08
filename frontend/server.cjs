const jsonServer = require('json-server');
const path = require('node:path');
const server = jsonServer.create();
server.use(jsonServer.defaults());
server.use((req, res, next) => {
  if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    return res.status(403).json({ message: 'Dados demonstrativos são somente leitura. Use a API autenticada para salvar.' });
  }
  next();
});
server.use(jsonServer.router(path.join(__dirname, 'db.json')));
module.exports = server;
if (require.main === module) server.listen(3001, '127.0.0.1');
