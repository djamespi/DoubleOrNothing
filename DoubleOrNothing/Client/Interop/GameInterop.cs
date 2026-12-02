using System.Text.Json;
using System.Text.Json.Serialization;
using DoubleOrNothing.Game;
using Microsoft.JSInterop;

namespace DoubleOrNothing.Client.Interop;

public sealed class GameInterop
{
    private readonly RunEconomy _economy = new();

    [JSInvokable]
    public string Bootstrap() => JsonSerializer.Serialize(new GameBootstrap(
        _economy.Run, GameCatalog.Tables, GameCatalog.Charms, TableRules.DiceLadder,
        Enumerable.Range(0, 13).Select(TableRules.HiLoOdds).ToArray(), TableRules.RouletteOrder,
        TableRules.RouletteReds, TableRules.SlotStrip, TableRules.SlotPayouts),
        GameJson.Default.GameBootstrap);

    [JSInvokable]
    public string CaptureCheckpoint() => JsonSerializer.Serialize(_economy.CaptureCheckpoint(), GameJson.Default.RunCheckpoint);

    [JSInvokable]
    public string? RestoreCheckpoint(string json)
    {
        try
        {
            var checkpoint = JsonSerializer.Deserialize(json, GameJson.Default.RunCheckpoint);
            return _economy.TryRestoreCheckpoint(checkpoint)
                ? JsonSerializer.Serialize(_economy.Run, GameJson.Default.GameRun)
                : null;
        }
        catch (JsonException)
        {
            return null;
        }
    }

    [JSInvokable]
    public string Change(string action, string? id, double amount, string? note)
    {
        double value = 0;
        switch (action)
        {
            case "start": _economy.Start(); break;
            case "settle": value = _economy.Settle(id!, amount, note!); break;
            case "visitTable": _economy.VisitTable(id!); break;
            case "buyCharm": value = _economy.BuyCharm(id!) ? 1 : 0; break;
            case "useCharm": value = _economy.UseCharm(id!) ? 1 : 0; break;
            case "marker": _economy.ToggleMarker(); break;
            case "pawn": value = _economy.Pawn(id!, atDawn: false); break;
            case "dawnPawn": value = _economy.Pawn(id!, atDawn: true); break;
            case "payPrincipal": value = _economy.PayPrincipal(amount); break;
            case "payDawn": value = _economy.PayDawn(amount) ? 1 : 0; break;
            case "nextNight": _economy.NextNight(); break;
            case "end": _economy.End(id!); break;
            case "growJackpot": _economy.GrowJackpot(amount); break;
            case "resetJackpot": _economy.ResetJackpot(); break;
            default: throw new ArgumentOutOfRangeException(nameof(action), action, "Unknown game action.");
        }

        return JsonSerializer.Serialize(new GameChange(_economy.Run, value), GameJson.Default.GameChange);
    }

    [JSInvokable]
    public double VigFor(int night, double debt) =>
        RunEconomy.VigFor(night, debt, _economy.Run.StartDebt, _economy.Run.MaxNights);

    [JSInvokable]
    public string ShuffleShoe() => JsonSerializer.Serialize(TableRules.ShuffleShoe(), GameJson.Default.PlayingCardArray);

    [JSInvokable]
    public string BlackjackTotal(string[] ranks) =>
        JsonSerializer.Serialize(TableRules.BlackjackTotal(ranks), GameJson.Default.HandValue);

    [JSInvokable]
    public double BlackjackProfit(string result, double wager) => TableRules.BlackjackProfit(result, wager);

    [JSInvokable]
    public int[] RollDice(bool fever) => TableRules.RollDice(fever);

    [JSInvokable]
    public string EvaluateDice(int[] faces, int rung, bool fever) =>
        JsonSerializer.Serialize(TableRules.EvaluateDice(faces, rung, fever, _economy.Run.Charms["die"] > 0),
            GameJson.Default.DiceResult);

    [JSInvokable]
    public double DiceProfit(double wager, int rung) => TableRules.DiceProfit(wager, rung);

    [JSInvokable]
    public string DrawCard() => JsonSerializer.Serialize(TableRules.DrawCard(), GameJson.Default.PlayingCard);

    [JSInvokable]
    public string HiLoResult(int current, int next, string guess) => TableRules.HiLoResult(current, next, guess);

    [JSInvokable]
    public double GrowHiLoPot(double pot, int current, string guess) => TableRules.GrowHiLoPot(pot, current, guess);

    [JSInvokable]
    public int[] ShuffleRatOdds() => TableRules.ShuffleRatOdds();

    [JSInvokable]
    public int PickRaceWinner(int[] odds) => TableRules.PickRaceWinner(odds);

    [JSInvokable]
    public double RatProfit(double wager, int odds, bool won) => TableRules.RatProfit(wager, odds, won);

    [JSInvokable]
    public int SpinWheel() => TableRules.SpinWheel();

    [JSInvokable]
    public int RoulettePayout(string id, int number) => TableRules.RoulettePayout(id, number);

    [JSInvokable]
    public int[] SpinReels(double[] heldPositions) => TableRules.SpinReels(heldPositions);

    [JSInvokable]
    public string EvaluateSlots(int[] positions, double wager, double jackpot) =>
        JsonSerializer.Serialize(TableRules.EvaluateSlots(positions, wager, jackpot), GameJson.Default.SlotResult);
}

internal sealed record GameChange(GameRun Run, double Value);

internal sealed record GameBootstrap(GameRun Run, IReadOnlyList<TableSpec> Tables, IReadOnlyList<CharmSpec> Charms,
    double[] DiceLadder, double[] HiLoOdds, int[] RouletteOrder, HashSet<int> RouletteReds,
    string[] SlotStrip, IReadOnlyDictionary<string, SlotPayout> SlotPayouts);

[JsonSourceGenerationOptions(PropertyNamingPolicy = JsonKnownNamingPolicy.CamelCase)]
[JsonSerializable(typeof(GameBootstrap))]
[JsonSerializable(typeof(GameChange))]
[JsonSerializable(typeof(GameRun))]
[JsonSerializable(typeof(RunCheckpoint))]
[JsonSerializable(typeof(PlayingCard[]))]
[JsonSerializable(typeof(HandValue))]
[JsonSerializable(typeof(DiceResult))]
[JsonSerializable(typeof(SlotResult))]
internal partial class GameJson : JsonSerializerContext
{
}
