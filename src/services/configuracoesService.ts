import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  type DocumentData,
} from 'firebase/firestore';
import type {
  ConfiguracaoSite,
  SalvarConfiguracaoSiteInput,
} from '../types/configuracao';
import {
  CONFIGURACAO_SITE_PADRAO,
  normalizarTempoMaximoHoras,
  sanitizarConfiguracaoSite,
} from '../utils/configuracaoSite';
import { db, handleFirestoreError, OperationType } from './firebase';

const COLECAO_CONFIGURACOES = 'configuracoes';
const DOC_GERAL = 'geral';
const CAMINHO_CONFIG_GERAL = `${COLECAO_CONFIGURACOES}/${DOC_GERAL}`;
const CACHE_TTL_MS = 5 * 60 * 1000;

let cacheConfig: { dados: ConfiguracaoSite; lidoEmMs: number } | null = null;
let leituraEmAndamento: Promise<ConfiguracaoSite> | null = null;

function mapearConfiguracaoSite(data: DocumentData | undefined): ConfiguracaoSite {
  if (!data) {
    return { ...CONFIGURACAO_SITE_PADRAO };
  }
  return {
    limitarPermanenciaAtivo: Boolean(data.limitarPermanenciaAtivo ?? false),
    tempoMaximoHoras: normalizarTempoMaximoHoras(data.tempoMaximoHoras),
    atualizadoEm: data.atualizadoEm ?? null,
  };
}

export async function obterConfiguracaoSite(opcoes?: {
  forcarAtualizacao?: boolean;
}): Promise<ConfiguracaoSite> {
  const agora = Date.now();
  const forcar = Boolean(opcoes?.forcarAtualizacao);

  if (!forcar && cacheConfig && agora - cacheConfig.lidoEmMs < CACHE_TTL_MS) {
    return cacheConfig.dados;
  }

  if (!forcar && leituraEmAndamento) {
    return leituraEmAndamento;
  }

  const promessa = (async () => {
    try {
      const ref = doc(db, COLECAO_CONFIGURACOES, DOC_GERAL);
      const snap = await getDoc(ref);
      const dados = snap.exists()
        ? mapearConfiguracaoSite(snap.data())
        : { ...CONFIGURACAO_SITE_PADRAO };
      cacheConfig = { dados, lidoEmMs: Date.now() };
      return dados;
    } catch (error) {
      if (cacheConfig) {
        return cacheConfig.dados;
      }
      console.warn('Não foi possível ler configuracoes/geral; usando padrão:', error);
      return { ...CONFIGURACAO_SITE_PADRAO };
    } finally {
      leituraEmAndamento = null;
    }
  })();

  if (!forcar) {
    leituraEmAndamento = promessa;
  }

  return promessa;
}

export async function salvarConfiguracaoSite(
  input: SalvarConfiguracaoSiteInput
): Promise<ConfiguracaoSite> {
  const sanitizado = sanitizarConfiguracaoSite(input);
  try {
    const ref = doc(db, COLECAO_CONFIGURACOES, DOC_GERAL);
    await setDoc(ref, {
      limitarPermanenciaAtivo: sanitizado.limitarPermanenciaAtivo,
      tempoMaximoHoras: sanitizado.tempoMaximoHoras,
      atualizadoEm: serverTimestamp(),
    });
    const atualizado: ConfiguracaoSite = {
      limitarPermanenciaAtivo: sanitizado.limitarPermanenciaAtivo,
      tempoMaximoHoras: sanitizado.tempoMaximoHoras,
      atualizadoEm: new Date(),
    };
    cacheConfig = { dados: atualizado, lidoEmMs: Date.now() };
    return atualizado;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, CAMINHO_CONFIG_GERAL);
  }
}
