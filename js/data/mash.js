// ============================================================
// js/data/mash.js
// Zweck:    Standard-Maischerasten pro Stil. Eigene Rasten ueberschreiben diese (state.mash).
// ============================================================
/**
 * Maischerasten pro Stil: [[Temperatur Grad C, Dauer min, Name], ...].
 * Die letzte Rast bei 78 Grad C ist das Abmaischen. Alle Rasten zwischen 58 und 73 Grad C bestimmen,
 * nach ihrer Dauer gewichtet, den Vergaerungsgrad (siehe calc/mash.js, effMashTemp/attEff).
 */
const MASH={
  helles:[[63,45,'Maltoserast'],[72,20,'Verzuckerungsrast'],[78,10,'Abmaischen']],
  pils:[[63,45,'Maltoserast'],[72,20,'Verzuckerungsrast'],[78,10,'Abmaischen']],
  maerzen:[[62,50,'Maltoserast'],[72,25,'Verzuckerungsrast'],[78,10,'Abmaischen']],
  dunkel:[[62,50,'Maltoserast'],[72,25,'Verzuckerungsrast'],[78,10,'Abmaischen']],
  schwarz:[[63,45,'Maltoserast'],[72,25,'Verzuckerungsrast'],[78,10,'Abmaischen']],
  weizen:[[45,15,'Ferulasäurerast'],[63,35,'Maltoserast'],[72,20,'Verzuckerungsrast'],[78,10,'Abmaischen']],
  pale:[[67,60,'Einstufige Infusion'],[78,10,'Abmaischen']],
  neipa:[[67,60,'Einstufige Infusion (vollmundig)'],[78,10,'Abmaischen']],
  irish:[[66,60,'Einstufige Infusion'],[78,10,'Abmaischen']],
  brown:[[66,60,'Einstufige Infusion'],[78,10,'Abmaischen']],
  stout:[[67,60,'Einstufige Infusion'],[78,10,'Abmaischen']],
  kellerbier:[[62,45,'Maltoserast'],[72,25,'Verzuckerungsrast'],[78,10,'Abmaischen']],
  landbier:[[63,45,'Maltoserast'],[72,20,'Verzuckerungsrast'],[78,10,'Abmaischen']],
  rauch:[[62,50,'Maltoserast'],[72,25,'Verzuckerungsrast'],[78,10,'Abmaischen']],
  bock:[[62,60,'Maltoserast'],[72,30,'Verzuckerungsrast'],[78,10,'Abmaischen']],
  weizendunkel:[[45,15,'Ferulasäurerast'],[63,35,'Maltoserast'],[72,20,'Verzuckerungsrast'],[78,10,'Abmaischen']],
  kolsch:[[63,45,'Maltoserast'],[72,25,'Verzuckerungsrast'],[78,10,'Abmaischen']],
  alt:[[63,45,'Maltoserast'],[72,25,'Verzuckerungsrast'],[78,10,'Abmaischen']],
  wiener:[[63,45,'Maltoserast'],[72,25,'Verzuckerungsrast'],[78,10,'Abmaischen']],
  ipa:[[66,60,'Einstufige Infusion'],[78,10,'Abmaischen']],
  porter:[[66,60,'Einstufige Infusion'],[78,10,'Abmaischen']],
  nepa:[[67,60,'Einstufige Infusion (vollmundig)'],[78,10,'Abmaischen']],
  doppelbock:[[62,60,'Maltoserast'],[72,30,'Verzuckerungsrast'],[78,10,'Abmaischen']],
  saison:[[64,60,'Einstufige Infusion (trocken)'],[78,10,'Abmaischen']],
  witbier:[[50,15,'Eiweißrast'],[64,40,'Maltoserast'],[72,20,'Verzuckerungsrast'],[78,10,'Abmaischen']],
  tripel:[[63,60,'Maltoserast (trocken)'],[72,15,'Verzuckerungsrast'],[78,10,'Abmaischen']],
  berliner:[[63,40,'Maltoserast'],[72,20,'Verzuckerungsrast'],[78,10,'Abmaischen']],
  gose:[[63,40,'Maltoserast'],[72,20,'Verzuckerungsrast'],[78,10,'Abmaischen']],
  barleywine:[[65,75,'Einstufige Infusion'],[78,10,'Abmaischen']],
  export:[[63,45,'Maltoserast'],[72,25,'Verzuckerungsrast'],[78,10,'Abmaischen']],
  rotbier:[[63,40,'Maltoserast'],[72,30,'Verzuckerungsrast'],[78,10,'Abmaischen']],
  eigen:[[66,60,'Einstufige Infusion'],[78,10,'Abmaischen']],
};
