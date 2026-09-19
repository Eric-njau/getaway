import { Matter, ConflictCheckItem } from '../types';

export class ConflictEngine {
  /**
   * Performs a comprehensive multi-factor conflict check across matters for the current tenant.
   */
  public static runConflictCheck(query: string, matters: Matter[]): ConflictCheckItem[] {
    const cleanQuery = query.trim().toLowerCase();
    if (!cleanQuery) return [];

    const results: ConflictCheckItem[] = [];

    // Helper for simple fuzzy token overlap / string similarity
    const calculateMatch = (target: string, queryStr: string): number => {
      const t = target.toLowerCase();
      const q = queryStr.toLowerCase();

      if (t === q) return 100;
      if (t.includes(q) || q.includes(t)) {
        return Math.min(95, Math.round((q.length / Math.max(t.length, 1)) * 100 + 40));
      }

      // Word token match
      const tTokens = t.split(/[\s,.-]+/);
      const qTokens = q.split(/[\s,.-]+/);
      let matches = 0;
      for (const qWord of qTokens) {
        if (qWord.length > 2 && tTokens.some((tWord) => tWord.includes(qWord) || qWord.includes(tWord))) {
          matches++;
        }
      }

      if (matches > 0) {
        return Math.round((matches / Math.max(qTokens.length, 1)) * 75);
      }

      return 0;
    };

    matters.forEach((matter) => {
      // 1. Check Matter Client
      const clientScore = calculateMatch(matter.clientName, cleanQuery);
      if (clientScore >= 45) {
        results.push({
          id: `conf_${matter.id}_client`,
          searchedTerm: query,
          matchName: matter.clientName,
          matchType: 'Client',
          matterNumber: matter.matterNumber,
          matterTitle: matter.title,
          similarityScore: clientScore,
          riskLevel: clientScore > 80 ? 'HIGH' : 'MEDIUM',
          details: `Direct match with existing active client on matter #${matter.matterNumber}.`,
        });
      }

      // 2. Check Parties (Adverse, Subsidiaries, Witnesses, Opposing Counsel)
      matter.parties.forEach((party) => {
        const partyScore = calculateMatch(party.name, cleanQuery);
        if (partyScore >= 45) {
          let risk: 'HIGH' | 'MEDIUM' | 'LOW' = 'MEDIUM';
          let details = `Named as ${party.role} on matter #${matter.matterNumber}.`;

          if (party.isAdverse) {
            risk = 'HIGH';
            details = `ADVERSE ENTITY: Currently named as adverse ${party.role} on active matter #${matter.matterNumber}. Direct conflict under Model Rule 1.7!`;
          } else if (party.role === 'Subsidiary' || party.role === 'Corporate Affiliate') {
            risk = partyScore > 75 ? 'HIGH' : 'MEDIUM';
            details = `Corporate affiliate or subsidiary associated with matter #${matter.matterNumber}.`;
          } else if (party.role === 'Witness') {
            risk = 'LOW';
            details = `Listed as material witness in #${matter.matterNumber}. Cross-examination conflict possible.`;
          }

          results.push({
            id: `conf_${matter.id}_${party.id}`,
            searchedTerm: query,
            matchName: party.name,
            matchType: party.isAdverse ? 'Adverse Party' : (party.role as any),
            matterNumber: matter.matterNumber,
            matterTitle: matter.title,
            similarityScore: partyScore,
            riskLevel: risk,
            details,
          });
        }
      });
    });

    return results.sort((a, b) => b.similarityScore - a.similarityScore);
  }
}
