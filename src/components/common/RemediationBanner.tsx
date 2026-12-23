import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import { Box, Typography, useTheme } from '@mui/material';
import { getRemediationUrl, useRemediationClaim } from '../../hooks/api';
import { OpaqueButton } from './OpaqueButton';

/**
 * Shown when the connected wallet has a remediation payment to claim. Links to the
 * remediation site. Renders nothing when no site is configured, no wallet is
 * connected, or the lookup fails.
 */
export const RemediationBanner = () => {
  const theme = useTheme();
  const remediationUrl = getRemediationUrl();
  const { data: hasClaim } = useRemediationClaim();

  if (remediationUrl === undefined || hasClaim !== true) {
    return <></>;
  }

  return (
    <OpaqueButton
      onClick={() => window.open(remediationUrl, '_blank', 'noopener,noreferrer')}
      palette={theme.palette.primary}
      sx={{
        width: '100%',
        display: 'flex',
        margin: '6px',
        padding: '12px',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingRight: '20px',
        textAlign: 'left',
      }}
    >
      <Box sx={{ display: 'flex', justifyContent: 'flex-start', alignItems: 'center' }}>
        <InfoOutlinedIcon sx={{ marginRight: '6px' }} />
        <Typography variant="body2">
          This wallet has a remediation payment to claim. Click here to verify and claim it.
        </Typography>
      </Box>
      <ArrowForwardIcon fontSize="inherit" />
    </OpaqueButton>
  );
};
