namespace DoubleOrNothing.Client.Domain;

public sealed record LedgerEntry(int Night, string What, double Delta);

public sealed record Heirloom(string Id, string Name, string Line, int Value)
{
    public bool Pawned { get; internal set; }
}

public sealed class GameRun
{
    public const int BaseJackpot = 1_500;
    public double Cash { get; internal set; } = 250;
    public double Debt { get; internal set; } = 5_000;
    public int StartDebt => 5_000;
    public int Night { get; internal set; } = 1;
    public int MaxNights => 5;
    public int Hands { get; internal set; } = 6;
    public int HandsPerNight => 6;
    public int Streak { get; internal set; }
    public int BestStreak { get; internal set; }
    public double Biggest { get; internal set; }
    public int Played { get; internal set; }
    public double Jackpot { get; internal set; } = BaseJackpot;
    public bool MarkerArmed { get; internal set; }
    public string? Ending { get; internal set; }
    public double VigDue => RunEconomy.VigFor(Night, Debt, StartDebt, MaxNights);
    public double StreakMultiplier => RunEconomy.MultiplierFor(Streak);
    public List<string> Tried { get; } = [];
    public Dictionary<string, int> Charms { get; } = GameCatalog.Charms.ToDictionary(charm => charm.Id, _ => 0);
    public List<Heirloom> Heirlooms { get; } =
    [
        new("watch", "FATHER'S WATCH", "STOPPED AT 2:14. STILL TICKS IN YOUR HEAD.", 200),
        new("ring", "WEDDING BAND", "SHE SAID KEEP IT. YOU SAID YOU WOULD.", 350),
        new("keys", "COUPE KEYS", "THE 34 COUPE. YOUR ONLY WAY OUT OF TOWN.", 500)
    ];
    public List<LedgerEntry> Ledger { get; } = [new(1, "STAKE FROM VANE", 250)];
}
