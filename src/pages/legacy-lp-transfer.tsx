import { Link, Stack, Typography, useTheme } from '@mui/material';
import { Address, Contract, Networks, rpc, scValToBigInt } from '@stellar/stellar-sdk';
import type { NextPage } from 'next';
import { useRef, useState } from 'react';
import { AnvilAlert } from '../components/common/AnvilAlert';
import { GoBackButton } from '../components/common/GoBackButton';
import { InputBar } from '../components/common/InputBar';
import { InputButton } from '../components/common/InputButton';
import { OpaqueButton } from '../components/common/OpaqueButton';
import { Row } from '../components/common/Row';
import { Section, SectionSize } from '../components/common/Section';
import { TxFeeSelector } from '../components/common/TxFeeSelector';
import { useSettings } from '../contexts/settings';
import { TxStatus, TxType, useWallet } from '../contexts/wallet';
import { useSimulateOperation } from '../hooks/api';
import { LEGACY_COMET_LP_ID, YSC_RECOVERY_ADDRESS } from '../utils/legacy_lp_return';
import { bigintToInput, scaleInputToBigInt } from '../utils/scval';

const LP_DECIMALS = 7;

const LegacyLpTransferForm: React.FC = () => {
  const theme = useTheme();
  const { connected, walletAddress, transferLegacyLpToYsc, restore, txStatus, txType } =
    useWallet();
  const [input, setInput] = useState('');
  const [working, setWorking] = useState(false);
  const [actionError, setActionError] = useState<string>();
  const [transferRestore, setTransferRestore] =
    useState<rpc.Api.SimulateTransactionRestoreResponse>();
  const inFlight = useRef(false);
  if (txStatus === TxStatus.SUCCESS && txType === TxType.CONTRACT && input !== '') {
    setInput('');
  }
  const isRecipient = walletAddress === YSC_RECOVERY_ADDRESS;
  const balanceOp =
    connected && !isRecipient && walletAddress
      ? new Contract(LEGACY_COMET_LP_ID)
          .call('balance', Address.fromString(walletAddress).toScVal())
          .toXdr('base64')
      : '';
  const balanceQuery = useSimulateOperation(balanceOp, balanceOp !== '');
  const balanceSim = balanceQuery.data;
  const balanceRestore =
    balanceSim && rpc.Api.isSimulationRestore(balanceSim) ? balanceSim : undefined;
  const restoreSim = balanceRestore ?? transferRestore;
  const balanceValue =
    balanceSim && rpc.Api.isSimulationSuccess(balanceSim) && balanceSim.result?.retval;
  const balance = balanceValue ? scValToBigInt(balanceValue) : undefined;
  const validInput = /^\d{0,32}(\.\d{0,7})?$/.test(input);
  const amount = validInput ? scaleInputToBigInt(input, LP_DECIMALS) : BigInt(0);
  const busy = working || txStatus !== TxStatus.NONE;
  const hasBalance = balance !== undefined && balance > BigInt(0);
  const canReturn = balance !== undefined && amount > BigInt(0) && amount <= balance;
  const canAct = connected && !isRecipient && !busy && (restoreSim !== undefined || canReturn);

  const updateAmount = (value: string) => {
    setInput(value);
    setActionError(undefined);
    setTransferRestore(undefined);
  };

  const handleAction = async () => {
    if (!canAct || inFlight.current) return;
    inFlight.current = true;
    setWorking(true);
    setActionError(undefined);
    try {
      if (restoreSim) {
        await restore(restoreSim);
        setTransferRestore(undefined);
      } else {
        setTransferRestore(await transferLegacyLpToYsc(amount));
      }
      await balanceQuery.refetch();
    } catch {
      setActionError('Unable to prepare the transaction. Try again.');
    } finally {
      inFlight.current = false;
      setWorking(false);
    }
  };

  let statusMessage = actionError;
  if (statusMessage === undefined) {
    if (!connected) statusMessage = 'Connect a wallet to transfer legacy LP tokens to YSC.';
    else if (isRecipient) statusMessage = 'The connected wallet is the YSC recipient.';
    else if (restoreSim) statusMessage = 'Restore expired ledger entries before transferring.';
    else if (balance === undefined) {
      statusMessage = balanceQuery.isPending
        ? 'Loading legacy LP balance…'
        : 'Unable to load your legacy LP token balance.';
    } else if (!hasBalance) {
      statusMessage = 'Your wallet has no legacy LP tokens to transfer.';
    } else if (input !== '' && amount <= BigInt(0)) {
      statusMessage = 'Enter a positive amount with up to seven decimal places.';
    } else if (amount > balance) {
      statusMessage = 'The transfer amount exceeds your legacy LP token balance.';
    }
  }

  return (
    <Stack spacing={2}>
      <Typography variant="h2">Transfer to YSC</Typography>
      <AnvilAlert
        severity="warning"
        message="This permanently transfers legacy Comet V1 BLND:USDC LP tokens from your wallet to the YieldBlox DAO Security Council to support remediation efforts."
      />
      <Stack spacing={0.5}>
        <Typography variant="h5">Recipient</Typography>
        <Link
          href={`https://stellar.expert/explorer/public/account/${YSC_RECOVERY_ADDRESS}`}
          target="_blank"
          rel="noreferrer"
          sx={{ overflowWrap: 'anywhere' }}
        >
          {YSC_RECOVERY_ADDRESS}
        </Link>
      </Stack>
      {balance !== undefined && (
        <Typography variant="body2">
          Wallet balance {bigintToInput(balance, LP_DECIMALS)} BLND:USDC LP tokens
        </Typography>
      )}
      <Stack spacing={0.5}>
        <Typography variant="h5">Amount to transfer</Typography>
        <InputBar
          symbol="BLND:USDC LP"
          value={input}
          onValueChange={updateAmount}
          palette={theme.palette.backstop}
        >
          <InputButton
            palette={theme.palette.backstop}
            onClick={() =>
              balance !== undefined && updateAmount(bigintToInput(balance, LP_DECIMALS))
            }
            disabled={busy || !hasBalance || restoreSim !== undefined}
            text="MAX"
          />
        </InputBar>
      </Stack>
      {statusMessage && (
        <AnvilAlert severity={actionError ? 'error' : 'info'} message={statusMessage} />
      )}
      <Stack direction="row" spacing={1} alignItems="center" justifyContent="space-between">
        <TxFeeSelector />
        <OpaqueButton palette={theme.palette.backstop} disabled={!canAct} onClick={handleAction}>
          {restoreSim ? 'Restore data' : 'Transfer to YSC'}
        </OpaqueButton>
      </Stack>
    </Stack>
  );
};

const LegacyLpTransfer: NextPage = () => {
  const { network } = useSettings();
  const { walletAddress } = useWallet();

  return (
    <Row>
      <Section width={SectionSize.FULL} dir="column" sx={{ gap: 2, padding: '12px' }}>
        <GoBackButton sx={{ alignSelf: 'flex-start' }} />
        {network.passphrase === Networks.PUBLIC ? (
          <LegacyLpTransferForm key={walletAddress} />
        ) : (
          <AnvilAlert message="You can transfer legacy LP tokens to YSC on Stellar mainnet." />
        )}
      </Section>
    </Row>
  );
};

export default LegacyLpTransfer;
