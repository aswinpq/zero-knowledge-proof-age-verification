pragma circom 2.0.0;

include "node_modules/circomlib/circuits/comparators.circom";

// Converts a date (year, month, day) to an approximate day count
// Uses: year*365 + month*30 + day (accurate within ~1 day for age verification)
template DateToDays() {
    signal input year;
    signal input month;
    signal input day;
    signal output days;

    signal yearDays;
    signal monthDays;
    
    yearDays <== year * 365;
    monthDays <== month * 30;
    days <== yearDays + monthDays + day;
}

// Proves that a person's age is >= minAge without revealing their birthdate
template AgeVerify() {
    // Private inputs (NEVER revealed)
    signal input birthYear;
    signal input birthMonth;
    signal input birthDay;

    // Public inputs (visible to verifier)
    signal input currentYear;
    signal input currentMonth;
    signal input currentDay;
    signal input minAge;

    // Output
    signal output isOldEnough;

    // --- Constraint 1: Validate birth date components are in range ---
    // Month: 1-12
    component monthGte1 = GreaterEqThan(8);
    monthGte1.in[0] <== birthMonth;
    monthGte1.in[1] <== 1;
    monthGte1.out === 1;

    component monthLte12 = LessEqThan(8);
    monthLte12.in[0] <== birthMonth;
    monthLte12.in[1] <== 12;
    monthLte12.out === 1;

    // Day: 1-31
    component dayGte1 = GreaterEqThan(8);
    dayGte1.in[0] <== birthDay;
    dayGte1.in[1] <== 1;
    dayGte1.out === 1;

    component dayLte31 = LessEqThan(8);
    dayLte31.in[0] <== birthDay;
    dayLte31.in[1] <== 31;
    dayLte31.out === 1;

    // Year: reasonable range (1900-2100)
    component yearGte = GreaterEqThan(16);
    yearGte.in[0] <== birthYear;
    yearGte.in[1] <== 1900;
    yearGte.out === 1;

    component yearLte = LessEqThan(16);
    yearLte.in[0] <== birthYear;
    yearLte.in[1] <== 2100;
    yearLte.out === 1;

    // --- Constraint 2: Convert dates to day counts ---
    component birthDays = DateToDays();
    birthDays.year <== birthYear;
    birthDays.month <== birthMonth;
    birthDays.day <== birthDay;

    component currentDays = DateToDays();
    currentDays.year <== currentYear;
    currentDays.month <== currentMonth;
    currentDays.day <== currentDay;

    // --- Constraint 3: Prove age >= minAge ---
    // Calculate minimum required days: minAge * 365
    signal minDays;
    minDays <== minAge * 365;

    // Calculate actual age in days: currentDays - birthDays
    // We need: currentDays - birthDays >= minDays
    // Rearranged: currentDays - birthDays - minDays >= 0
    signal ageDays;
    ageDays <== currentDays.days - birthDays.days;

    component ageCheck = GreaterEqThan(32);
    ageCheck.in[0] <== ageDays;
    ageCheck.in[1] <== minDays;
    ageCheck.out === 1;

    // All constraints passed
    isOldEnough <== 1;
}

component main {public [currentYear, currentMonth, currentDay, minAge]} = AgeVerify();
