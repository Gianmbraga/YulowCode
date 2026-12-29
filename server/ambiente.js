// Com uma chave no ambiente, o SDK cobraria pela API em vez de usar a assinatura.
export const getAmbienteSemChave = () => {
    const { ANTHROPIC_API_KEY, ANTHROPIC_AUTH_TOKEN, ...ambiente } = process.env;
    return ambiente;
};
