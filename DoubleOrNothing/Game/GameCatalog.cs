namespace DoubleOrNothing.Game;

public sealed record TableSpec(string Id, string Name, int Night, string Host, string Blurb);
public sealed record CharmSpec(string Id, string Name, int Cost, string Where, string Desc);

public static class GameCatalog
{
    public static IReadOnlyList<TableSpec> Tables { get; } =
    [
        new("blackjack", "Velvet 21", 1, "Madame Solange", "Blackjack. Beat the dealer to 21 without going over. Steady odds."),
        new("slots", "Gilded Crown", 1, "The Machine", "A three-reel slot. Hold and respin. Three crowns win the jackpot."),
        new("dice", "Devil's Bones", 2, "Lucky", "Push-your-luck dice. Climb to 13x, but any skull burns the pot."),
        new("hilo", "Midnight Hi-Lo", 3, "Pearl", "Guess if the next card is higher or lower. Every right call grows the pot."),
        new("rats", "Rat Race", 4, "Otto", "Bet on one of five sewer rats. Long shots pay up to 12x."),
        new("roulette", "Red Wheel", 5, "Roux", "Roulette. Red or black pays even. One lucky number pays 35 to 1."),
    ];

    public static IReadOnlyList<CharmSpec> Charms { get; } =
    [
        new("sleeve", "Marked Sleeve", 120, "Velvet 21", "Peek at the dealer's hidden card."),
        new("die", "Loaded Die", 150, "Devil's Bones", "Turns one rolled skull into a six."),
        new("magnet", "Brass Magnet", 160, "Gilded Crown", "Nudge one reel a notch up or down."),
        new("marker", "Double Marker", 140, "any table", "Your next win pays double profit."),
        new("second-chance", "Second Chance", 100, "Midnight Hi-Lo", "Keeps your pot after a wrong call."),
        new("track-ticket", "Track Ticket", 60, "Rat Race", "Refunds half a losing stake."),
        new("green-token", "Green Token", 50, "Red Wheel", "Saves even-money bets on zero."),
    ];
}
