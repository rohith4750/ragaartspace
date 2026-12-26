'use client';

import React from 'react';
import AssignmentIcon from '@mui/icons-material/AssignmentOutlined';
import CheckIcon from '@mui/icons-material/Check';
import InventoryIcon from '@mui/icons-material/Inventory2Outlined';
import LocalShippingIcon from '@mui/icons-material/LocalShippingOutlined';
import Box from '@mui/material/Box';
import Step from '@mui/material/Step';
import StepConnector, { stepConnectorClasses } from '@mui/material/StepConnector';
import StepLabel from '@mui/material/StepLabel';
import Stepper from '@mui/material/Stepper';
import Typography from '@mui/material/Typography';

const STEPS = [
  { label: 'Placed', desc: 'We have your order.', icon: AssignmentIcon },
  { label: 'Processing', desc: 'We are getting your package ready.', icon: InventoryIcon },
  { label: 'Shipped', desc: 'Your package is with the courier.', icon: LocalShippingIcon },
  { label: 'Delivered', desc: 'Your package has arrived. Enjoy it!', icon: CheckIcon },
];

const line = (
  <StepConnector
    sx={{
      top: 22,
      left: 'calc(-50% + 24px)',
      right: 'calc(50% + 24px)',
      [`& .${stepConnectorClasses.line}`]: { borderTopWidth: 4, borderColor: 'divider' },
      [`&.${stepConnectorClasses.active} .${stepConnectorClasses.line}, &.${stepConnectorClasses.completed} .${stepConnectorClasses.line}`]:
        { borderColor: 'success.main' },
    }}
  />
);

/** How far a paid order is. */
export default function OrderSteps({ current }: { current: number }) {
  return (
    <>
      <Stepper alternativeLabel activeStep={current} connector={line}>
        {STEPS.map(({ label, icon: Icon }, index) => {
          const isDone = index <= current;
          return (
            <Step key={label} aria-current={index === current ? 'step' : undefined} sx={{ px: 0 }}>
              <StepLabel
                icon={
                  <Box
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      width: 48,
                      height: 48,
                      borderRadius: '50%',
                      color: isDone ? 'success.contrastText' : 'text.secondary',
                      bgcolor: isDone ? 'success.main' : 'divider',
                      outline: index === current ? '4px solid' : 'none',
                      outlineColor: 'secondary.main',
                    }}
                  >
                    <Icon />
                  </Box>
                }
                slots={{ stepIcon: StepIcon }}
              >
                {label}
              </StepLabel>
            </Step>
          );
        })}
      </Stepper>
      <Typography sx={{ mt: 1.5, textAlign: 'center' }}>{STEPS[current].desc}</Typography>
    </>
  );
}

/** Shows our own icon instead of a number. */
function StepIcon({ icon }: { icon?: React.ReactNode }) {
  return icon;
}
