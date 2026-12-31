import { SplitType } from '@prisma/client';
import React, { useCallback, useMemo } from 'react';

import {
  DEFAULT_SPLIT_TYPES,
  type SerializedDefaultSplitConfig,
  deserializeDefaultSplit,
  isDefaultSplitType,
  serializeDefaultSplit,
} from '~/lib/defaultSplit';
import { type Participant, useAddExpenseStore } from '~/store/addStore';

import { SplitExpenseForm } from '../AddExpense/SplitTypeSection';

interface DefaultSplitSettingsProps {
  participants: Participant[];
  defaultSplit: SerializedDefaultSplitConfig | null | undefined;
  /** The trigger. */
  children: React.ReactNode;
  onSave: (defaultSplit: SerializedDefaultSplitConfig) => void;
}

export const DefaultSplitSettings: React.FC<DefaultSplitSettingsProps> = ({
  participants,
  defaultSplit,
  children,
  onSave,
}) => {
  const splitType = useAddExpenseStore((s) => s.splitType);
  const splitShares = useAddExpenseStore((s) => s.splitShares);
  const editorParticipants = useAddExpenseStore((s) => s.participants);
  const { applySplitPreset, resetState, setAmount, setParticipants } = useAddExpenseStore(
    (s) => s.actions,
  );

  const parsedDefaultSplit = useMemo(() => deserializeDefaultSplit(defaultSplit), [defaultSplit]);

  const onTriggerClick = useCallback(() => {
    resetState();
    setParticipants(participants);
    setAmount(10000n);

    if (parsedDefaultSplit) {
      applySplitPreset(parsedDefaultSplit.splitType, parsedDefaultSplit.shares);
    }
  }, [applySplitPreset, parsedDefaultSplit, participants, resetState, setAmount, setParticipants]);

  const onOpenChange = useCallback(
    (open: boolean) => {
      if (!open) {
        resetState();
      }
    },
    [resetState],
  );

  const onDrawerSave = useCallback(() => {
    if (!isDefaultSplitType(splitType)) {
      return;
    }

    const shares = Object.fromEntries(
      editorParticipants.map((participant) => {
        const fallbackShare = splitType === SplitType.EQUAL ? 1n : 0n;
        return [participant.id, splitShares[participant.id]?.[splitType] ?? fallbackShare];
      }),
    );

    onSave(
      serializeDefaultSplit({
        splitType,
        shares,
      }),
    );
    resetState();
  }, [editorParticipants, onSave, resetState, splitShares, splitType]);

  return (
    <SplitExpenseForm
      allowedSplitTypes={DEFAULT_SPLIT_TYPES}
      hideAmounts
      onSave={onDrawerSave}
      onOpenChange={onOpenChange}
      onTriggerClick={onTriggerClick}
    >
      {children}
    </SplitExpenseForm>
  );
};
