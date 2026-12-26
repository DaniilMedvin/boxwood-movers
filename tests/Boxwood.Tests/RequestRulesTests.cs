using Boxwood.Api.Requests;

namespace Boxwood.Tests;

public class RequestRulesTests
{
    [Theory]
    [InlineData(RequestStatus.New, RequestStatus.Confirmed, true)]
    [InlineData(RequestStatus.New, RequestStatus.Cancelled, true)]
    [InlineData(RequestStatus.New, RequestStatus.Done, false)]
    [InlineData(RequestStatus.Confirmed, RequestStatus.OnTheWay, true)]
    [InlineData(RequestStatus.Confirmed, RequestStatus.New, false)]
    [InlineData(RequestStatus.OnTheWay, RequestStatus.Cancelled, false)]
    [InlineData(RequestStatus.OnTheWay, RequestStatus.Done, true)]
    [InlineData(RequestStatus.Done, RequestStatus.Cancelled, false)]
    [InlineData(RequestStatus.Cancelled, RequestStatus.Confirmed, false)]
    public void Status_moves_only_forward(RequestStatus from, RequestStatus to, bool allowed) =>
        Assert.Equal(allowed, RequestRules.CanMove(from, to));

    [Theory]
    [InlineData("k7md-42xr")]
    [InlineData(" K7MD 42XR ")]
    [InlineData("k7md42xr")]
    public void Code_is_accepted_as_people_type_it(string typed) =>
        Assert.Equal("K7MD-42XR", RequestRules.NormalizeCode(typed));

    [Fact]
    public void New_code_survives_normalization()
    {
        string code = RequestRules.NewCode();
        Assert.Equal(code, RequestRules.NormalizeCode(code));
    }
}
