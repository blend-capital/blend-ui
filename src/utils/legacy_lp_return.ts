import { Address, Contract, nativeToScVal, xdr } from '@stellar/stellar-sdk';

export const LEGACY_COMET_LP_ID = 'CAS3FL6TLZKDGGSISDBWGGPXT3NRR4DYTZD7YOD3HMYO6LTJUVGRVEAM';
export const YSC_RECOVERY_ADDRESS = 'GBCAS7XIGDRZY4BMABJMGGW7J3YTITRRV5BTEMFQE5ZZSSVWHHX2ZSS4';

export function buildLegacyLpReturnOperation(from: string, amount: bigint): xdr.Operation {
  return new Contract(LEGACY_COMET_LP_ID).call(
    'transfer',
    Address.fromString(from).toScVal(),
    Address.fromString(YSC_RECOVERY_ADDRESS).toScVal(),
    nativeToScVal(amount, { type: 'i128' })
  );
}
