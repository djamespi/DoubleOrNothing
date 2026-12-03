using System.Text.Json.Serialization;

namespace DoubleOrNothing.Game;

public sealed record LedgerEntry(int Night, string What, double Delta)
{
    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    public string? PrincipalCreditTableId { get; init; }
}

public sealed record Heirloom(string Id, string Name, string Line, int Value)
{
    public bool Pawned { get; internal set; }
}

public sealed class GameRun
{
    public const int BaseJackpot = 1_500;
    private const int NightlyHandLimit = 12;

    public double Cash { get; internal set; } = 250;
    public double Debt { get; internal set; } = 5_000;
    public int StartDebt => 5_000;
    public int Night { get; internal set; } = 1;
    public int MaxNights => 5;
    public int Hands { get; internal set; } = NightlyHandLimit;
    public int HandsPerNight => NightlyHandLimit;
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
        new("watch", "Father's watch", "Stopped at 2:14. Still ticks in your head.", 200),
        new("ring", "Wedding band", "She said keep it. You said you would.", 350),
        new("keys", "Coupe keys", "The 34 coupe. Your only way out of town.", 500)
    ];
    public List<LedgerEntry> Ledger { get; } = [new(1, "Stake from Vane", 250)];
}
