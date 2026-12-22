import { Controller, Get } from '@nestjs/common';
import { PrismaService } from '../comum/prisma.service';

@Controller('observatorios')
export class ObservatoriosController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  listar() {
    return this.prisma.observatorio.findMany({ orderBy: { nome: 'asc' } });
  }
}
