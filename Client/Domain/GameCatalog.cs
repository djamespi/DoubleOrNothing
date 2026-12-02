namespace DoubleOrNothing.Client.Domain;

public sealed record TableSpec(string Id, string Name, int Night, string Host, string Blurb);
public sealed record CharmSpec(string Id, string Name, int Cost, string Where, string Desc);

public static class GameCatalog
{
    public static IReadOnlyList<TableSpec> Tables { get; } =
    [
        new("blackjack", "VELVET 21", 1, "MADAME SOLANGE", "BLACKJACK. BEAT THE DEALER TO 21 WITHOUT GOING OVER. STEADY ODDS."),
        new("slots", "GILDED CROWN", 1, "THE MACHINE", "A THREE-REEL SLOT. HOLD AND RESPIN. THREE CROWNS WIN THE JACKPOT."),
        new("dice", "DEVIL'S BONES", 2, "LUCKY", "PUSH-YOUR-LUCK DICE. CLIMB TO 13X, BUT ANY SKULL BURNS THE POT."),
        new("hilo", "MIDNIGHT HI-LO", 3, "PEARL", "GUESS IF THE NEXT CARD IS HIGHER OR LOWER. EVERY RIGHT CALL GROWS THE POT."),
        new("rats", "RAT RACE", 4, "OTTO", "BET ON ONE OF FIVE SEWER RATS. LONG SHOTS PAY UP TO 12X."),
        new("roulette", "RED WHEEL", 5, "ROUX", "ROULETTE. RED OR BLACK PAYS EVEN. ONE LUCKY NUMBER PAYS 35 TO 1."),
    ];

    public static IReadOnlyList<CharmSpec> Charms { get; } =
    [
        new("sleeve", "MARKED SLEEVE", 120, "VELVET 21", "PEEK AT THE DEALER'S HIDDEN CARD."),
        new("die", "LOADED DIE", 150, "DEVIL'S BONES", "TURNS ONE ROLLED SKULL INTO A SIX."),
        new("magnet", "BRASS MAGNET", 160, "GILDED CROWN", "NUDGE ONE REEL A NOTCH UP OR DOWN."),
        new("marker", "DOUBLE MARKER", 140, "ANY TABLE", "YOUR NEXT WIN PAYS DOUBLE PROFIT."),
    ];
}
