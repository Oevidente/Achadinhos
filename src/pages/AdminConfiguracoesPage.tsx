import { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Loader2,
  Save,
  Settings2,
  SlidersHorizontal,
} from 'lucide-react';
import { ExtratorConfigModal } from '../components/ExtratorConfigModal';
import {
  obterConfiguracaoSite,
  salvarConfiguracaoSite,
} from '../services/configuracoesService';
import {
  CONFIGURACAO_SITE_PADRAO,
  formatarDuracaoPermanencia,
  PRESETS_PERMANENCIA_HORAS,
  TEMPO_MAXIMO_PERMANENCIA_HORAS,
  TEMPO_MINIMO_PERMANENCIA_HORAS,
  validarTempoMaximoHorasInput,
} from '../utils/configuracaoSite';

interface AdminConfiguracoesPageProps {
  onToast: (tipo: 'sucesso' | 'erro', mensagem: string) => void;
}

export function AdminConfiguracoesPage({ onToast }: AdminConfiguracoesPageProps) {
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);

  const [limitarPermanenciaAtivo, setLimitarPermanenciaAtivo] = useState(
    CONFIGURACAO_SITE_PADRAO.limitarPermanenciaAtivo
  );
  const [horasInput, setHorasInput] = useState(
    String(CONFIGURACAO_SITE_PADRAO.tempoMaximoHoras)
  );
  const [erroHoras, setErroHoras] = useState<string | null>(null);
  const [configExtratorAberta, setConfigExtratorAberta] = useState(false);

  const carregarConfig = useCallback(async () => {
    setCarregando(true);
    try {
      const config = await obterConfiguracaoSite({ forcarAtualizacao: true });
      setLimitarPermanenciaAtivo(config.limitarPermanenciaAtivo);
      setHorasInput(String(config.tempoMaximoHoras));
      setErroHoras(null);
    } catch {
      onToast('erro', 'Não foi possível carregar as configurações do site.');
    } finally {
      setCarregando(false);
    }
  }, [onToast]);

  useEffect(() => {
    void carregarConfig();
  }, [carregarConfig]);

  const validacaoAtual = validarTempoMaximoHorasInput(horasInput);

  const handleAlterarHoras = (novoValor: string) => {
    setHorasInput(novoValor);
    const res = validarTempoMaximoHorasInput(novoValor);
    setErroHoras(res.erro);
  };

  const handleSelecionarPreset = (horas: number) => {
    setHorasInput(String(horas));
    setErroHoras(null);
    if (!limitarPermanenciaAtivo) {
      setLimitarPermanenciaAtivo(true);
    }
  };

  const handleSalvar = async (e: React.FormEvent) => {
    e.preventDefault();

    const validacao = validarTempoMaximoHorasInput(horasInput);
    if (limitarPermanenciaAtivo && (!validacao.valido || validacao.horas === null)) {
      setErroHoras(validacao.erro ?? 'Informe um tempo válido entre 1 e 48 horas.');
      return;
    }

    const horasParaSalvar =
      validacao.valido && validacao.horas !== null
        ? validacao.horas
        : CONFIGURACAO_SITE_PADRAO.tempoMaximoHoras;

    setSalvando(true);
    try {
      const salva = await salvarConfiguracaoSite({
        limitarPermanenciaAtivo,
        tempoMaximoHoras: horasParaSalvar,
      });
      setLimitarPermanenciaAtivo(salva.limitarPermanenciaAtivo);
      setHorasInput(String(salva.tempoMaximoHoras));
      setErroHoras(null);
      onToast(
        'sucesso',
        salva.limitarPermanenciaAtivo
          ? `Configuração salva: ofertas expiram após ${formatarDuracaoPermanencia(salva.tempoMaximoHoras)}.`
          : 'Configuração salva: limite automático de permanência desativado.'
      );
    } catch {
      onToast('erro', 'Não foi possível salvar as configurações. Verifique sua conexão.');
    } finally {
      setSalvando(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-white">
          Configurações gerais do site
        </h1>
        <p className="text-sm text-slate-400">
          Defina regras globais aplicadas automaticamente na vitrine pública e no painel.
        </p>
      </div>

      {carregando ? (
        <div className="rounded-xl border border-[#1E2A20] bg-[#0F1410] p-8 flex items-center justify-center gap-3 text-sm text-slate-300">
          <Loader2 className="w-4 h-4 animate-spin text-[#22C55E]" />
          Carregando configurações...
        </div>
      ) : (
        <form onSubmit={(e) => void handleSalvar(e)} className="space-y-6">
          <section
            aria-labelledby="titulo-permanencia"
            className="rounded-xl border border-[#1E2A20] bg-[#0F1410] p-5 sm:p-6 space-y-5"
          >
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-lg bg-[#22C55E]/15 border border-[#22C55E]/30 flex items-center justify-center text-[#22C55E] shrink-0">
                  <Clock className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <h2
                    id="titulo-permanencia"
                    className="text-base font-semibold text-white"
                  >
                    Tempo máximo de permanência da oferta
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                    Quando ativado, ofertas publicadas há mais tempo que o limite definido saem automaticamente da vitrine pública (máximo de 2 dias / 48 horas).
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 shrink-0 self-start">
                <span
                  className={`text-xs font-semibold ${
                    limitarPermanenciaAtivo ? 'text-[#4ADE80]' : 'text-slate-400'
                  }`}
                >
                  {limitarPermanenciaAtivo ? 'Ativado' : 'Desativado'}
                </span>
                <button
                  id="switch-limitar-permanencia"
                  type="button"
                  role="switch"
                  aria-checked={limitarPermanenciaAtivo}
                  aria-label="Limitar tempo máximo de permanência da oferta"
                  onClick={() => {
                    setLimitarPermanenciaAtivo((prev) => !prev);
                    setErroHoras(null);
                  }}
                  className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#22C55E] ${
                    limitarPermanenciaAtivo
                      ? 'bg-[#22C55E] border-[#22C55E]'
                      : 'bg-[#070A07] border-[#2C3E2F]'
                  }`}
                >
                  <span
                    className={`inline-block h-5 w-5 rounded-full transition-transform ${
                      limitarPermanenciaAtivo
                        ? 'translate-x-6 bg-[#052E16]'
                        : 'translate-x-1 bg-slate-400'
                    }`}
                  />
                </button>
              </div>
            </div>

            <div
              className={`rounded-xl border border-[#1E2A20] bg-[#070A07] p-4 space-y-4 transition-opacity ${
                limitarPermanenciaAtivo ? 'opacity-100' : 'opacity-60'
              }`}
            >
              <div className="space-y-2">
                <span className="block text-xs font-medium text-slate-300">
                  Atalhos rápidos (até 2 dias)
                </span>
                <div className="flex flex-wrap gap-2">
                  {PRESETS_PERMANENCIA_HORAS.map((preset) => {
                    const selecionado =
                      validacaoAtual.valido && validacaoAtual.horas === preset.horas;
                    return (
                      <button
                        key={preset.horas}
                        type="button"
                        onClick={() => handleSelecionarPreset(preset.horas)}
                        className={`px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                          selecionado
                            ? 'border-[#22C55E] bg-[#122616] text-[#86EFAC]'
                            : 'border-[#1E2A20] bg-[#0F1410] hover:bg-[#172119] text-slate-300'
                        }`}
                      >
                        {preset.rotulo}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
                <div>
                  <label
                    htmlFor="campo-tempo-maximo-horas"
                    className="block text-xs font-medium text-slate-300 mb-1.5"
                  >
                    Tempo máximo personalizado (em horas)
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      id="campo-tempo-maximo-horas"
                      type="number"
                      min={TEMPO_MINIMO_PERMANENCIA_HORAS}
                      max={TEMPO_MAXIMO_PERMANENCIA_HORAS}
                      step={1}
                      value={horasInput}
                      onChange={(e) => handleAlterarHoras(e.target.value)}
                      disabled={!limitarPermanenciaAtivo}
                      className={`w-full rounded-lg border bg-[#0F1410] px-3 py-2 text-sm text-white tabular-nums focus:outline-none disabled:cursor-not-allowed ${
                        erroHoras
                          ? 'border-red-500 focus:border-red-400'
                          : 'border-[#1E2A20] focus:border-[#22C55E]'
                      }`}
                    />
                    <span className="text-xs font-medium text-slate-400 shrink-0">
                      horas
                    </span>
                  </div>
                  {erroHoras ? (
                    <p className="mt-1.5 text-xs text-red-400">{erroHoras}</p>
                  ) : (
                    <p className="mt-1.5 text-[11px] text-slate-400">
                      Permitido de {TEMPO_MINIMO_PERMANENCIA_HORAS}h até{' '}
                      {TEMPO_MAXIMO_PERMANENCIA_HORAS}h (2 dias).
                    </p>
                  )}
                </div>

                <div className="rounded-lg border border-[#1E2A20] bg-[#0B100C] p-3 space-y-1">
                  <p className="text-[11px] font-medium text-slate-400 flex items-center gap-1.5">
                    <CheckCircle2
                      className={`w-3.5 h-3.5 shrink-0 ${
                        limitarPermanenciaAtivo ? 'text-[#22C55E]' : 'text-slate-500'
                      }`}
                    />
                    <span>Regra aplicada na vitrine</span>
                  </p>
                  <p className="text-xs text-slate-200 leading-relaxed">
                    {limitarPermanenciaAtivo
                      ? validacaoAtual.valido && validacaoAtual.horas !== null
                        ? `Ofertas ficam no ar por até ${formatarDuracaoPermanencia(validacaoAtual.horas)} após a publicação.`
                        : 'Ajuste um valor válido entre 1 e 48 horas.'
                      : 'Desativado: as ofertas permanecem visíveis até a data de validade individual ou desativação manual.'}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end pt-2 border-t border-[#1E2A20]">
              <button
                type="submit"
                disabled={salvando || (limitarPermanenciaAtivo && !validacaoAtual.valido)}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#22C55E] hover:bg-[#16A34A] text-[#052E16] font-bold text-sm transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {salvando ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                <span>{salvando ? 'Salvando...' : 'Salvar configurações'}</span>
              </button>
            </div>
          </section>

          <section
            aria-labelledby="titulo-extrator-atalho"
            className="rounded-xl border border-[#1E2A20] bg-[#0F1410] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-lg bg-[#141E16] border border-[#1E2A20] flex items-center justify-center text-slate-300 shrink-0">
                <SlidersHorizontal className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h2
                  id="titulo-extrator-atalho"
                  className="text-sm font-semibold text-white"
                >
                  Extrator de links (Google Apps Script)
                </h2>
                <p className="text-xs text-slate-400">
                  Configure ou teste a URL e o token secreto usados para preencher e revalidar preços automaticamente.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setConfigExtratorAberta(true)}
              className="inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-lg border border-[#1E2A20] bg-[#070A07] hover:bg-[#172119] text-xs sm:text-sm font-medium text-slate-200 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Settings2 className="w-4 h-4 text-[#22C55E]" />
              <span>Configurar extrator</span>
            </button>
          </section>
        </form>
      )}

      <ExtratorConfigModal
        aberto={configExtratorAberta}
        onFechar={() => setConfigExtratorAberta(false)}
        onToast={onToast}
      />
    </div>
  );
}
