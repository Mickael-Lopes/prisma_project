// Execute localmente: npm run admin:grant -- email@example.com
require('dotenv/config');
const { PrismaService } = require('../dist/src/prisma/prisma.service');
const email = process.argv[2];
if (!email || !email.includes('@')) {
  console.error('Informe o e-mail de um usuário existente: npm run admin:grant -- email@example.com');
  process.exitCode = 1;
} else {
  const prisma = new PrismaService();
  prisma.user.update({ where: { email }, data: { profile: 'ADMIN' }, select: { email: true, profile: true } })
    .then(user => console.log(`Perfil ADMIN atribuído a ${user.email}.`))
    .catch(() => { console.error('Não foi possível promover o usuário. Verifique o e-mail e a conexão com o banco.'); process.exitCode = 1; })
    .finally(() => prisma.$disconnect());
}
