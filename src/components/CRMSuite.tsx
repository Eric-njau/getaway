import React from 'react';
import { CRMSuite, CRMSuiteProps } from './CRM/CRMSuite';

export const CRMSuiteWrapper: React.FC<CRMSuiteProps> = (props) => {
  return <CRMSuite {...props} />;
};

export { CRMSuite };
export default CRMSuite;
