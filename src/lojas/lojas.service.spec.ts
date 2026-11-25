import { ForbiddenException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PrismaService } from '../prisma/prisma.service.js';
import { LojasService } from './lojas.service.js';

const DONO = 1;
const OUTRO = 2;

describe('LojasService', () => {
  let service: LojasService;
  const prisma = {
    loja: {
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
    categoria: { findUnique: vi.fn() },
  };

  beforeEach(() => {
    vi.resetAllMocks();
    prisma.loja.findUnique.mockResolvedValue({ id: 10, usuarioId: DONO });
    prisma.categoria.findUnique.mockResolvedValue({ id: 3, nome: 'Moda' });
    prisma.loja.create.mockImplementation(({ data }) => ({ id: 10, ...data, categoria: null }));
    prisma.loja.update.mockImplementation(({ data }) => ({ id: 10, ...data, categoria: null }));

    // Prisma falso: os testes não precisam de banco
    service = new LojasService(prisma as unknown as PrismaService);
  });

  it('recusa com 403 quando outro usuário tenta editar a loja', async () => {
    await expect(service.update(10, { nome: 'Nova' }, OUTRO)).rejects.toBeInstanceOf(ForbiddenException);
    expect(prisma.loja.update).not.toHaveBeenCalled();
  });

  it('recusa com 403 quando outro usuário tenta apagar a loja', async () => {
    await expect(service.remove(10, OUTRO)).rejects.toBeInstanceOf(ForbiddenException);
    expect(prisma.loja.delete).not.toHaveBeenCalled();
  });

  it('deixa o dono editar a loja', async () => {
    await service.update(10, { nome: 'Nova' }, DONO);
    expect(prisma.loja.update).toHaveBeenCalledOnce();
  });

  it('não deixa o dono trocar o usuarioId ou o id ao editar', async () => {
    const corpo = { nome: 'Nova', usuarioId: OUTRO, id: 99 } as unknown as { nome: string };
    await service.update(10, corpo, DONO);

    const { data } = prisma.loja.update.mock.calls[0][0];
    expect(data.nome).toBe('Nova');
    expect(data).not.toHaveProperty('usuarioId');
    expect(data).not.toHaveProperty('id');
  });

  it('ao criar, o dono é sempre quem está logado', async () => {
    const corpo = { nome: 'Loja', categoriaId: 3, usuarioId: OUTRO, id: 99 } as unknown as {
      nome: string;
      categoriaId: number;
    };
    await service.create(corpo, DONO);

    const { data } = prisma.loja.create.mock.calls[0][0];
    expect(data.usuarioId).toBe(DONO);
    expect(data).not.toHaveProperty('id');
  });
});
