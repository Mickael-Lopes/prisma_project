import { Body, Controller, Get, Req, UseGuards, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiBearerAuth } from '@nestjs/swagger';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Get('me')
  @UseGuards(AuthGuard('jwt'))
  @ApiBearerAuth('token')
  @ApiOperation({ summary: 'Consultar usuário e perfil da sessão atual' })
  me(@Req() request: { user: { userId: number; email: string; name: string | null; profile: string } }) {
    return request.user;
  }

  @Post('login')
  @HttpCode(HttpStatus.OK) // POST retorna 201 por padrão; no login o correto é 200
  @ApiOperation({
    summary: 'Autenticar usuário e gerar token JWT',
    description: 'ADMIN e USER podem fazer login. Copie o access_token retornado para Authorize. Fazer login aqui não substitui automaticamente o token de Authorize. Apenas ADMIN pode gerenciar registros. ADMIN e USER podem usar /learning para matrícula, conclusão de aulas e emissão de certificados próprios. Confira o perfil autorizado em GET /auth/me.',
  })
  @ApiResponse({ status: 200, description: 'Login realizado com sucesso.' })
  @ApiResponse({ status: 401, description: 'E-mail ou senha incorretos.' })
  login(@Body() loginDto: LoginDto) {
    return this.authService.login(loginDto);
  }
}
