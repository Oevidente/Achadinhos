import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatarDuracaoPermanencia,
  normalizarTempoMaximoHoras,
  produtoExcedeuPermanencia,
  sanitizarConfiguracaoSite,
  TEMPO_MAXIMO_PERMANENCIA_HORAS,
  validarTempoMaximoHorasInput,
} from './configuracaoSite';

test('TEMPO_MAXIMO_PERMANENCIA_HORAS é estritamente 48 horas (2 dias)', () => {
  assert.equal(TEMPO_MAXIMO_PERMANENCIA_HORAS, 48);
});

test('normalizarTempoMaximoHoras limita valores entre 1 e 48 horas', () => {
  assert.equal(normalizarTempoMaximoHoras(0), 1);
  assert.equal(normalizarTempoMaximoHoras(-5), 1);
  assert.equal(normalizarTempoMaximoHoras(12), 12);
  assert.equal(normalizarTempoMaximoHoras(24), 24);
  assert.equal(normalizarTempoMaximoHoras(48), 48);
  assert.equal(normalizarTempoMaximoHoras(72), 48);
  assert.equal(normalizarTempoMaximoHoras(Number.NaN), 48);
});

test('validarTempoMaximoHorasInput rejeita acima de 48h, menores que 1h e decimais', () => {
  assert.equal(validarTempoMaximoHorasInput('').valido, false);
  assert.equal(validarTempoMaximoHorasInput('0').valido, false);
  assert.equal(validarTempoMaximoHorasInput('49').valido, false);
  assert.equal(validarTempoMaximoHorasInput('24.5').valido, false);

  const ok24 = validarTempoMaximoHorasInput('24');
  assert.equal(ok24.valido, true);
  assert.equal(ok24.horas, 24);

  const ok48 = validarTempoMaximoHorasInput('48');
  assert.equal(ok48.valido, true);
  assert.equal(ok48.horas, 48);
});

test('sanitizarConfiguracaoSite garante boolean e limite máximo de 48 horas', () => {
  assert.deepEqual(
    sanitizarConfiguracaoSite({ limitarPermanenciaAtivo: true, tempoMaximoHoras: 96 }),
    { limitarPermanenciaAtivo: true, tempoMaximoHoras: 48 }
  );
  assert.deepEqual(sanitizarConfiguracaoSite(undefined), {
    limitarPermanenciaAtivo: false,
    tempoMaximoHoras: 48,
  });
});

test('formatarDuracaoPermanencia exibe horas e equivalência em dias', () => {
  assert.equal(formatarDuracaoPermanencia(1), '1 hora');
  assert.equal(formatarDuracaoPermanencia(12), '12 horas');
  assert.equal(formatarDuracaoPermanencia(24), '24 horas (1 dia)');
  assert.equal(formatarDuracaoPermanencia(36), '36 horas (1 dia e 12h)');
  assert.equal(formatarDuracaoPermanencia(48), '48 horas (2 dias)');
});

test('produtoExcedeuPermanencia respeita switch desligado e calcula expiração por criadoEm', () => {
  const referencia = new Date('2026-11-30T12:00:00Z');
  const produto50h = { criadoEm: new Date('2026-11-28T10:00:00Z') }; // 50h atrás
  const produto30h = { criadoEm: new Date('2026-11-29T06:00:00Z') }; // 30h atrás
  const produto10h = { criadoEm: new Date('2026-11-30T02:00:00Z') }; // 10h atrás

  assert.equal(
    produtoExcedeuPermanencia(
      produto50h,
      { limitarPermanenciaAtivo: false, tempoMaximoHoras: 24 },
      referencia
    ),
    false
  );

  assert.equal(
    produtoExcedeuPermanencia(
      produto50h,
      { limitarPermanenciaAtivo: true, tempoMaximoHoras: 48 },
      referencia
    ),
    true
  );

  assert.equal(
    produtoExcedeuPermanencia(
      produto30h,
      { limitarPermanenciaAtivo: true, tempoMaximoHoras: 48 },
      referencia
    ),
    false
  );

  assert.equal(
    produtoExcedeuPermanencia(
      produto30h,
      { limitarPermanenciaAtivo: true, tempoMaximoHoras: 24 },
      referencia
    ),
    true
  );

  assert.equal(
    produtoExcedeuPermanencia(
      produto10h,
      { limitarPermanenciaAtivo: true, tempoMaximoHoras: 24 },
      referencia
    ),
    false
  );
});
