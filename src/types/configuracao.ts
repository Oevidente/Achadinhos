import type { Timestamp } from 'firebase/firestore';

export interface ConfiguracaoSite {
  limitarPermanenciaAtivo: boolean;
  tempoMaximoHoras: number;
  atualizadoEm: Timestamp | Date | null;
}

export interface SalvarConfiguracaoSiteInput {
  limitarPermanenciaAtivo: boolean;
  tempoMaximoHoras: number;
}

export type PoliticaPermanencia = Pick<
  ConfiguracaoSite,
  'limitarPermanenciaAtivo' | 'tempoMaximoHoras'
>;
