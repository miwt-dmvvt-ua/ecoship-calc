export function calcCII({ shipType, dwt, distanceNm, fuelTons, cf, year }, ciiParams) {
  const params = ciiParams.shipTypes[shipType] || ciiParams.shipTypes.bulk;
  const z = ciiParams.zFactors[String(year)] ?? 0.11;
  const ciiRef = params.a * Math.pow(dwt, -params.c);
  const ciiReq = ciiRef * (1 - z);
  const attained = (fuelTons * cf * 1e6) / (dwt * distanceNm);
  const ratio = attained / ciiReq;
  const [d1, d2, d3, d4] = params.dd;
  let rating = 'E';
  if (ratio <= d1) rating = 'A';
  else if (ratio <= d2) rating = 'B';
  else if (ratio <= d3) rating = 'C';
  else if (ratio <= d4) rating = 'D';
  return { attained, ciiReq, ciiRef, rating, ratio, boundaries: { d1, d2, d3, d4 } };
}

export function calcFuelEU({ fuelTons, fuelKey, year }, efData) {
  const fuel = efData.fuels[fuelKey] || efData.fuels.VLSFO;
  const energyMj = fuelTons * 1000 * fuel.lcv;
  const actualIntensity = fuel.wtt + fuel.ttw;
  const reduction = efData.fueleu.targets[String(year)] ?? 0.02;
  const targetIntensity = efData.fueleu.baseline2020 * (1 - reduction);
  const balanceGj = ((targetIntensity - actualIntensity) * energyMj) / 1e6;
  const penaltyEur = balanceGj < 0 ? Math.abs(balanceGj) * efData.fueleu.penaltyEurPerGj : 0;
  return { actualIntensity, targetIntensity, balanceGj, penaltyEur, energyMj };
}

export function calcMRVAndETS({ fuelTons, cf, dwt, distanceNm, euaPrice, year }, efData) {
  const co2Tons = fuelTons * cf;
  const phaseIn = efData.euEts.phaseIn[String(year)] ?? 1.0;
  const etsCostEur = co2Tons * phaseIn * (euaPrice ?? efData.euEts.defaultEuaPriceEur);
  return {
    co2Tons,
    fuelPerNm: (fuelTons * 1000) / distanceNm,
    co2PerNm: (co2Tons * 1000) / distanceNm,
    fuelPerTnm: (fuelTons * 1e6) / (dwt * distanceNm),
    co2PerTnm: (co2Tons * 1e6) / (dwt * distanceNm),
    etsCostEur,
    phaseIn
  };
}
