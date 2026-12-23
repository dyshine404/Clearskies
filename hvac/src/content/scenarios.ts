// Fault Finder service calls. In results, {dew R-410A 24} and {bub R-410A 100} are replaced by the saturation
// pressure in psig at that temperature, so readings always agree with the app's pressure-temperature tables.
export interface Test { id: string; label: string; icon: string; result: string }
export interface Scenario {
  id: string; title: string; tier: number; system: string; complaint: string; tests: Test[];
  choices: string[]; answer: number; explain: string; fix: string;
}

const air = (ret: number, sup: number): Test => ({ id: 'air', label: 'Return and supply air', icon: 'wind', result: `Return ${ret}°F, supply ${sup}°F. Split: ${ret - sup}°F.` });
const low = (r: string, sat: number, sh: number): Test => ({ id: 'low', label: 'Suction pressure and line temp', icon: 'gauge', result: `{dew ${r} ${sat}} psig (${sat}°F saturation). Suction line ${sat + sh}°F. Superheat: ${sh}°F.` });
const high = (r: string, sat: number, sc: number): Test => ({ id: 'high', label: 'Liquid pressure and line temp', icon: 'gauge', result: `{bub ${r} ${sat}} psig (${sat}°F saturation). Liquid line ${sat - sc}°F. Subcooling: ${sc}°F.` });

export const SCENARIOS: Scenario[] = [
  {
    id: 'low-charge', title: 'Runs all day, never catches up', tier: 2, system: 'Split AC · R-410A · TXV · 92°F outdoors',
    complaint: '"It runs constantly and the house only gets down to 79. The big copper line outside used to sweat. Now it is dry."',
    tests: [low('R-410A', 24, 32), high('R-410A', 100, 3), air(76, 65),
      { id: 'filter', label: 'Filter and indoor coil', icon: 'search', result: 'Filter is clean. Coil is clean, with frost starting on the first few rows only.' },
      { id: 'amps', label: 'Compressor amps', icon: 'bolt', result: '6.1 A. Nameplate RLA is 11.5 A.' },
      { id: 'cond', label: 'Outdoor coil', icon: 'fan', result: 'Clean. Fan runs. Discharge air is barely warm.' }],
    choices: ['Low refrigerant charge', 'Dirty air filter', 'Overcharged system', 'Dirty condenser coil'], answer: 0,
    explain: 'Low suction with high superheat means the evaporator is starved. Low subcooling means there is no liquid stacked in the condenser either. Starved on both sides points to too little refrigerant in the system.',
    fix: 'Refrigerant does not wear out, so find and repair the leak. Then recover, pressure test, evacuate and weigh in the factory charge.',
  },
  {
    id: 'low-airflow', title: 'Ice on the suction line', tier: 2, system: 'Split AC · R-22 · fixed orifice · 88°F outdoors',
    complaint: '"There is ice on the pipe at the outdoor unit and hardly any air comes out of the vents."',
    tests: [low('R-22', 30, 2), high('R-22', 104, 9), air(74, 50),
      { id: 'filter', label: 'Filter and indoor coil', icon: 'search', result: 'The 1-inch filter is packed gray and bowed into the rack. Coil face behind it is frosting.' },
      { id: 'static', label: 'Total external static', icon: 'wind', result: '0.92 in. w.c. The air handler is rated for 0.50 in. w.c.' },
      { id: 'amps', label: 'Compressor amps', icon: 'bolt', result: '8.4 A. Nameplate RLA is 13.2 A.' }],
    choices: ['Low refrigerant charge', 'Low indoor airflow', 'Restricted liquid line', 'Failed compressor valves'], answer: 1,
    explain: 'Low suction with LOW superheat is the tell. The coil is full of refrigerant, but there is not enough warm air crossing it to boil it off. The high temperature split and high static confirm low airflow.',
    fix: 'Replace the filter, thaw the coil completely, then recheck airflow and charge. Never adjust charge on a system with an airflow problem.',
  },
  {
    id: 'dirty-condenser', title: 'Trips off on hot afternoons', tier: 3, system: 'Split AC · R-410A · TXV · 90°F outdoors',
    complaint: '"It works in the morning. By mid afternoon the outdoor unit shuts off, then comes back on its own later."',
    tests: [low('R-410A', 50, 9), high('R-410A', 135, 9), air(77, 62),
      { id: 'amps', label: 'Compressor amps', icon: 'bolt', result: '13.9 A. Nameplate RLA is 12.2 A.' },
      { id: 'cond', label: 'Outdoor coil', icon: 'fan', result: 'Fins are matted with cottonwood seed and grass clippings. Fan runs at normal speed.' },
      { id: 'filter', label: 'Filter and indoor coil', icon: 'search', result: 'Clean filter, clean coil.' }],
    choices: ['Overcharged system', 'Non-condensables in the system', 'Dirty condenser coil', 'Low indoor airflow'], answer: 2,
    explain: 'Condensing temperature is 45°F above outdoor air, far above the usual 15–25°F. Subcooling is normal, so it is not extra refrigerant. The condenser simply cannot reject heat, and the blocked fins show why. High head drives amps up until a safety trips.',
    fix: 'Power off, wash the coil from the inside out, then recheck head pressure and amps.',
  },
  {
    id: 'restriction', title: 'Charge was "topped off" twice', tier: 4, system: 'Split AC · R-410A · TXV · 93°F outdoors',
    complaint: '"Two other companies added refrigerant this summer. It cooled for a day each time, then went back to this."',
    tests: [low('R-410A', 22, 34), high('R-410A', 108, 21), air(76, 66),
      { id: 'drier', label: 'Temperature across filter drier', icon: 'thermo', result: 'Inlet 87°F, outlet 79°F. An 8°F drop across the drier.' },
      { id: 'filter', label: 'Filter and indoor coil', icon: 'search', result: 'Clean filter, clean coil, no frost.' },
      { id: 'amps', label: 'Compressor amps', icon: 'bolt', result: '6.8 A. Nameplate RLA is 12.0 A.' }],
    choices: ['Low refrigerant charge', 'Restricted filter drier', 'Dirty condenser coil', 'Oversized metering device'], answer: 1,
    explain: 'The low side looks starved, like a low charge. But subcooling is high: the refrigerant is all there, backed up in the condenser. Something between the condenser and evaporator is blocking it, and the temperature drop across the drier shows where.',
    fix: 'Recover the charge, replace the filter drier, evacuate, and weigh in the correct charge. The added refrigerant made it overcharged as well.',
  },
  {
    id: 'overcharge', title: 'Loud compressor after a tune-up', tier: 3, system: 'Split AC · R-22 · fixed orifice · 85°F outdoors',
    complaint: '"A guy serviced it last week and said he added some Freon to be safe. Now the outdoor unit is noisy and the bill jumped."',
    tests: [low('R-22', 52, 1), high('R-22', 128, 26), air(75, 60),
      { id: 'amps', label: 'Compressor amps', icon: 'bolt', result: '15.6 A. Nameplate RLA is 13.4 A.' },
      { id: 'cond', label: 'Outdoor coil', icon: 'fan', result: 'Clean. Fan runs normally.' },
      { id: 'filter', label: 'Filter and indoor coil', icon: 'search', result: 'Clean filter. Suction line is sweating heavily all the way to the compressor shell.' }],
    choices: ['Dirty condenser coil', 'Low indoor airflow', 'Overcharged system', 'Failed compressor valves'], answer: 2,
    explain: 'High head with very high subcooling means liquid is stacked deep in the condenser. On a fixed orifice, the extra pressure also pushes too much refrigerant into the evaporator, so superheat falls to almost nothing and liquid can reach the compressor.',
    fix: 'Recover refrigerant in steps until total superheat matches the target for today\'s indoor wet bulb and outdoor dry bulb.',
  },
  {
    id: 'bad-compressor', title: 'Runs but does not cool', tier: 4, system: 'Split AC · R-410A · TXV · 92°F outdoors',
    complaint: '"Both units are running and air comes out, but it is not cold at all."',
    tests: [low('R-410A', 62, 18), high('R-410A', 96, 4), air(78, 72),
      { id: 'amps', label: 'Compressor amps', icon: 'bolt', result: '5.2 A. Nameplate RLA is 12.0 A.' },
      { id: 'cond', label: 'Outdoor coil', icon: 'fan', result: 'Clean. Discharge air is the same temperature as outdoor air.' },
      { id: 'pump', label: 'Pump-down test', icon: 'search', result: 'With the liquid valve front-seated, suction will not pull below {dew R-410A 48} psig.' }],
    choices: ['Low refrigerant charge', 'Compressor not pumping', 'Restricted metering device', 'Dirty condenser coil'], answer: 1,
    explain: 'High suction with low head means the compressor is not building a pressure difference. Low amps show it is doing little work. A healthy compressor would pull the low side down quickly on a pump-down test.',
    fix: 'Confirm it is not a stuck reversing valve or bypassing internal relief, then replace the compressor and find out what killed it.',
  },
  {
    id: 'capacitor', title: 'Outdoor unit hums, then clicks', tier: 3, system: 'Split AC · single-phase 240 V',
    complaint: '"The fan outside spins but it blows warm air inside. I hear a hum every few minutes and then a click."',
    tests: [
      { id: 'volts', label: 'Voltage at contactor', icon: 'bolt', result: '241 V on the line side. 240 V on the load side with the contactor pulled in.' },
      { id: 'cap', label: 'Run capacitor', icon: 'gauge', result: 'Rated 45/5 µF ±6%. HERM to C measures 11.8 µF. FAN to C measures 4.9 µF. The top is domed.' },
      { id: 'wind', label: 'Compressor windings', icon: 'search', result: 'C–R 0.9 Ω, C–S 1.6 Ω, R–S 2.5 Ω. No reading from any terminal to ground.' },
      { id: 'amps', label: 'Compressor amps at start', icon: 'bolt', result: 'Jumps to 68 A (locked rotor), holds for about 4 seconds, then the overload opens.' },
      { id: 'tstat', label: 'Thermostat signal', icon: 'thermo', result: '26 V between Y and C at the outdoor unit.' }],
    choices: ['Failed run capacitor', 'Open compressor winding', 'Pitted contactor', 'Low line voltage'], answer: 0,
    explain: 'Power and control voltage are good and the windings check out (C–R plus C–S equals R–S, nothing to ground). The compressor side of the capacitor has lost most of its capacitance, so the motor cannot start and trips on overload.',
    fix: 'Discharge and replace the capacitor with the same µF rating and equal or higher voltage. Then confirm normal running amps.',
  },
  {
    id: 'flame-sensor', title: 'Furnace lights, then quits', tier: 3, system: '80% gas furnace · hot surface igniter',
    complaint: '"I hear it start and see the flame through the window, then it goes out after a few seconds. It tries a few times and gives up."',
    tests: [
      { id: 'seq', label: 'Watch the sequence', icon: 'search', result: 'Inducer starts, igniter glows, burners light cleanly across all ports, flame drops out after 5 seconds. Three tries, then lockout.' },
      { id: 'ua', label: 'Flame signal', icon: 'gauge', result: '0.4 µA DC while the burners are lit. This board needs about 1 µA or more to hold the valve open.' },
      { id: 'rod', label: 'Flame sensor rod', icon: 'flame', result: 'Rod sits in the flame. It has a dull white coating. Ceramic is not cracked.' },
      { id: 'gas', label: 'Manifold gas pressure', icon: 'gauge', result: '3.5 in. w.c. on natural gas. Matches the rating plate.' },
      { id: 'ps', label: 'Pressure switch', icon: 'wind', result: 'Closes when the inducer runs and stays closed.' }],
    choices: ['Failed igniter', 'Dirty flame sensor', 'Low gas pressure', 'Stuck pressure switch'], answer: 1,
    explain: 'The burners light, so ignition and gas are fine. The board shuts the gas valve because it cannot prove flame: the microamp signal is too low. The oxide coating on the rod insulates it from the flame.',
    fix: 'Clean the rod gently with a fine abrasive pad, check the burner ground, and confirm the signal is back to several microamps.',
  },
  {
    id: 'pressure-switch', title: 'Inducer runs, nothing else happens', tier: 3, system: '95% condensing gas furnace',
    complaint: '"I can hear a small motor running in the furnace, but it never lights. There is a blinking light on the board."',
    tests: [
      { id: 'code', label: 'Board fault code', icon: 'search', result: 'Flash code: pressure switch did not close.' },
      { id: 'ps', label: 'Pressure switch voltage', icon: 'bolt', result: '24 V to ground on one terminal, 0 V on the other with the inducer running. The switch is open.' },
      { id: 'mano', label: 'Pressure at the switch port', icon: 'gauge', result: '−0.35 in. w.c. The switch is marked −0.90 in. w.c.' },
      { id: 'hose', label: 'Hose and port', icon: 'drop', result: 'The hose has water in it. Water is standing in the collector box.' },
      { id: 'trap', label: 'Condensate trap and drain', icon: 'drop', result: 'Trap is packed with brown sludge. No water moves through it.' },
      { id: 'vent', label: 'Vent and intake pipes', icon: 'wind', result: 'Clear, sloped back to the furnace, terminations open.' }],
    choices: ['Failed pressure switch', 'Failed inducer motor', 'Blocked condensate drain', 'Blocked vent pipe'], answer: 2,
    explain: 'The switch is doing its job: draft really is weak, as the manometer shows. Water backed up in the collector box is choking the inducer\'s airflow, and the plugged trap is why the water cannot leave.',
    fix: 'Clean and prime the trap, clear the hose and port, and confirm the switch closes with pressure beyond its setpoint. Never jumper a pressure switch and leave.',
  },
  {
    id: 'defrost', title: 'Heat pump is a block of ice', tier: 4, system: 'Heat pump · R-410A · 28°F outdoors',
    complaint: '"The outdoor unit is covered in ice and the electric bill is huge. The house stays warm, but only on the backup heat."',
    tests: [
      { id: 'coil', label: 'Outdoor coil', icon: 'snow', result: 'Encased in solid ice on all sides, top to bottom. Gutters above it are not dripping on the unit.' },
      { id: 'fan', label: 'Outdoor fan motor', icon: 'fan', result: 'Runs at normal speed in heating mode.' },
      { id: 'force', label: 'Force a defrost at the board', icon: 'bolt', result: 'Jumping the test pins starts a defrost: reversing valve shifts, fan stops, ice starts melting.' },
      { id: 'sensor', label: 'Defrost coil sensor', icon: 'thermo', result: 'Reads OL (open). A 10 kΩ sensor should read roughly 30 kΩ near freezing.' },
      { id: 'rv', label: 'Reversing valve coil', icon: 'search', result: 'Coil resistance is normal. 24 V appears at the coil during the forced defrost.' }],
    choices: ['Low refrigerant charge', 'Failed defrost sensor', 'Stuck reversing valve', 'Failed outdoor fan motor'], answer: 1,
    explain: 'The board, reversing valve and fan all work when a defrost is forced. The system just never starts one by itself, because the open sensor tells the board the coil is never cold enough to need it.',
    fix: 'Replace the sensor with the correct part, mount it in the original spot, clear the ice in defrost, then check charge by the manufacturer\'s heating method.',
  },
  {
    id: 'lv-short', title: 'Fuse blows when cooling starts', tier: 4, system: 'Split AC with gas furnace · 24 V controls',
    complaint: '"The thermostat went blank. The last tech put in a fuse and it blew again the moment the AC kicked on."',
    tests: [
      { id: 'fuse', label: 'Control board fuse', icon: 'bolt', result: '3 A fuse is blown. With a new fuse, the fan-only call (G) runs fine. It blows the instant Y is energized.' },
      { id: 'ycoil', label: 'Resistance Y to C at furnace', icon: 'gauge', result: '0.4 Ω with the outdoor wires connected.' },
      { id: 'coil', label: 'Contactor coil alone', icon: 'search', result: '14 Ω with its wires removed. Normal for a 24 V coil.' },
      { id: 'wire', label: 'Y to C with contactor disconnected', icon: 'gauge', result: 'Still 0.3 Ω between the two thermostat wires at the furnace.' },
      { id: 'look', label: 'Inspect the outdoor cable', icon: 'search', result: 'The thermostat cable is chewed through where it leaves the wall. Bare copper strands are touching.' }],
    choices: ['Shorted contactor coil', 'Failed transformer', 'Shorted thermostat cable', 'Failed control board'], answer: 2,
    explain: 'The fuse only blows on a Y call, so the short is in the Y circuit. The contactor coil has normal resistance by itself, yet the wires still read near zero with it disconnected. The short is in the cable between furnace and condenser.',
    fix: 'Replace or repair the damaged cable section, protect it in conduit, and confirm Y to C reads the coil resistance before powering up.',
  },
  {
    id: 'freezer', title: 'Walk-in freezer warming up', tier: 5, system: 'Walk-in freezer · R-404A · electric defrost · −10°F setpoint',
    complaint: '"The freezer is at 14 degrees and climbing. Product is getting soft. The fans are running."',
    tests: [
      { id: 'coil', label: 'Evaporator coil', icon: 'snow', result: 'Fins are packed solid with white frost front to back. Almost no air comes through.' },
      low('R-404A', -32, 2),
      { id: 'clock', label: 'Defrost control', icon: 'clock', result: 'Four defrosts a day, starting on schedule. Terminates at 55°F coil temperature, 40-minute fail-safe.' },
      { id: 'heat', label: 'Heater amps during defrost', icon: 'bolt', result: '0.0 A on the heater circuit. The data plate shows 9.6 A.' },
      { id: 'ohm', label: 'Defrost heater resistance', icon: 'gauge', result: 'OL (open) across the heater leads with power locked out.' },
      { id: 'door', label: 'Door and gaskets', icon: 'search', result: 'Gaskets seal. Door closes fully. Strip curtain is in place.' }],
    choices: ['Low refrigerant charge', 'Failed defrost clock', 'Open defrost heater', 'Leaking door gasket'], answer: 2,
    explain: 'The control calls for defrost on time, but no current flows and the heater reads open. Without heat the frost never clears, air cannot cross the coil, suction drops and the box warms.',
    fix: 'Replace the heater, manually defrost the coil completely, check the termination and fan-delay controls, and watch one full defrost cycle.',
  },
];
