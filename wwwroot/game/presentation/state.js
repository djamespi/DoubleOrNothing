export let config;
export let GAMES;
export let CHARMS;

export function configure(catalog) {
    config = catalog;
    GAMES = catalog.tables;
    CHARMS = catalog.charms;
}

export function gameSpec(id) {
    return GAMES.find(table => table.id === id);
}

export function unlocked(run, id) {
    return gameSpec(id).night <= run.night;
}

export function money(value) {
    const dollars = Math.abs(Math.round(value)).toLocaleString("en-US");
    return value < 0 ? `-$${dollars}` : `$${dollars}`;
}
