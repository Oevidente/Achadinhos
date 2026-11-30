import type {
  ConfiguracaoSite,
  PoliticaPermanencia,
  SalvarConfiguracaoSiteInput,
} from '../types/configuracao';
import type { Produto } from '../types/produto';

export const TEMPO_MINIMO_PERMANENCIA_HORAS = 1;
export const TEMPO_MAXIMO_PERMANENCIA_HORAS = 48; // Máximo 2 dias

export const PRESETS_PERMANENCIA_HORAS: readonly {
  horas: number;
  rotulo: string;
}[] = [
  { horas: 12, rotulo: '12 horas' },
  { horas: 24, rotulo: '24 horas (1 dia)' },
  { horas: 36, rotulo: '36 horas (1,5 dia)' },
  { horas: 48, rotulo: '48 horas (2 dias)' },
];

export const CONFIGURACAO_SITE_PADRAO: ConfiguracaoSite = {
  limitarPermanenciaAtivo: false,
  tempoMaximoHoras: TEMPO_MAXIMO_PERMANENCIA_HORAS,
  atualizadoEm: null,
};

function extrairTimestampConfigMs(valor: Produto['criadoEm'] | undefined): number {
  if (!valor) return 0;
  if (valor instanceof Date) return valor.getTime();
  if (typeof (valor as { toMillis?: () => number }).toMillis === 'function') {
    return (valor as { toMillis: () => number }).toMillis();
  }
  if (typeof (valor as { toDate?: () => Date }).toDate === 'function') {
    return (valor as { toDate: () => Date }).toDate().getTime();
  }
  return 0;
}

export function normalizarTempoMaximoHoras(valor: unknown): number {
  const numero = Number(valor);
  if (!Number.isFinite(numero)) {
    return TEMPO_MAXIMO_PERMANENCIA_HORAS;
  }
  const inteiro = Math.round(numero);
  return Math.max(
    TEMPO_MINIMO_PERMANENCIA_HORAS,
    Math.min(TEMPO_MAXIMO_PERMANENCIA_HORAS, inteiro)
  );
}

export function validarTempoMaximoHorasInput(valor: string | number): {
  valido: boolean;
  horas: number | null;
  erro: string | null;
} {
  const bruto = typeof valor === 'string' ? valor.trim() : String(valor);
  if (!bruto) {
    return {
      valido: false,
      horas: null,
      erro: 'Informe o tempo máximo em horas (entre 1 e 48).',
    };
  }
  const numero = Number(bruto);
  if (!Number.isFinite(numero) || !Number.isInteger(numero)) {
    return {
      valido: false,
      horas: null,
      erro: 'Informe um número inteiro de horas (sem decimais).',
    };
  }
  if (numero < TEMPO_MINIMO_PERMANENCIA_HORAS) {
    return {
      valido: false,
      horas: null,
      erro: `O tempo mínimo permitido é de ${TEMPO_MINIMO_PERMANENCIA_HORAS} hora.`,
    };
  }
  if (numero > TEMPO_MAXIMO_PERMANENCIA_HORAS) {
    return {
      valido: false,
      horas: null,
      erro: `O tempo máximo permitido é de 2 dias (${TEMPO_MAXIMO_PERMANENCIA_HORAS} horas).`,
    };
  }
  return {
    valido: true,
    horas: numero,
    erro: null,
  };
}

export function sanitizarConfiguracaoSite(
  input: Partial<SalvarConfiguracaoSiteInput> | null | undefined
): SalvarConfiguracaoSiteInput {
  return {
    limitarPermanenciaAtivo: Boolean(input?.limitarPermanenciaAtivo ?? false),
    tempoMaximoHoras: normalizarTempoMaximoHoras(input?.tempoMaximoHoras),
  };
}

export function formatarDuracaoPermanencia(horasBrutas: number): string {
  const horas = normalizarTempoMaximoHoras(horasBrutas);
  if (horas === 1) return '1 hora';
  if (horas === 24) return '24 horas (1 dia)';
  if (horas === 48) return '48 horas (2 dias)';
  if (horas > 24) {
    const resto = horas - 24;
    return `${horas} horas (1 dia e ${resto}h)`;
  }
  return `${horas} horas`;
}

export function produtoExcedeuPermanencia(
  produto: Partial<Pick<Produto, 'criadoEm'>>,
  politica?: PoliticaPermanencia | null,
  referencia: Date = new Date()
): boolean {
  if (!politica?.limitarPermanenciaAtivo) {
    return false;
  }
  const criadoMs = extrairTimestampConfigMs(produto.criadoEm);
  if (criadoMs <= 0) {
    return false;
  }
  const horasLimite = normalizarTempoMaximoHoras(politica.tempoMaximoHoras);
  const limiteMs = horasLimite * 60 * 60 * 1000;
  return referencia.getTime() - criadoMs >= limiteMs;
}
