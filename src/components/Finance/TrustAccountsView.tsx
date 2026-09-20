import React from 'react';
import { Tenant, Matter, TrustTransaction, User as AppUser } from '../../types';
import { IOLTATrustAccounting } from '../IOLTATrustAccounting';

interface TrustAccountsViewProps {
  tenant: Tenant;
  currentUser: AppUser;
  matters: Matter[];
  transactions: TrustTransaction[];
  onProcessTransaction: (
    matter: Matter,
    amount: number,
    type: TrustTransaction['type'],
    description: string,
    refNumber: string
  ) => void;
}

export const TrustAccountsView: React.FC<TrustAccountsViewProps> = (props) => {
  return <IOLTATrustAccounting {...props} />;
};
