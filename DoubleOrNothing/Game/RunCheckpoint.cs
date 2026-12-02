namespace DoubleOrNothing.Game;

public sealed record RunCheckpoint(
    int Version, int Night, double Cash, double Debt, int Streak, int BestStreak,
    double Biggest, int Played, double Jackpot, bool MarkerArmed, string[] Tried,
    Dictionary<string, int> Charms, string[] Pawned, LedgerEntry[] Ledger);
