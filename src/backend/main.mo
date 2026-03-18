import OutCall "http-outcalls/outcall";
import Text "mo:core/Text";
import Array "mo:core/Array";
import Order "mo:core/Order";
import Map "mo:core/Map";
import Principal "mo:core/Principal";
import Time "mo:core/Time";
import Int "mo:core/Int";
import Runtime "mo:core/Runtime";
import MixinAuthorization "authorization/MixinAuthorization";
import AccessControl "authorization/access-control";
import BlobStorageMixin "blob-storage/Mixin";
import InviteLinks "invite-links/invite-links-module";

actor {
  let accessControlState = AccessControl.initState();
  include MixinAuthorization(accessControlState);
  include BlobStorageMixin();

  let inviteLinksState = InviteLinks.initState();

  // Legacy types kept for upgrade compatibility (previously stored in stable state)
  type _LegacyConversation = {
    id : Text;
    name : Text;
    lastMessage : Text;
    lastTimestamp : Int;
  };

  type _LegacyMessage = {
    id : Text;
    conversationId : Text;
    sender : Text;
    content : Text;
    timestamp : Int;
  };

  // These MUST remain declared to preserve upgrade compatibility with previous version
  let conversations = Map.empty<Text, _LegacyConversation>();
  let messages = Map.empty<Text, _LegacyMessage>();

  public type UserProfile = {
    name : Text;
  };

  let userProfiles = Map.empty<Principal, UserProfile>();

  public type DirectMessage = {
    id : Text;
    sender : Principal;
    recipient : Principal;
    content : Text;
    attachmentUrl : ?Text;
    timestamp : Int;
  };

  public type ConversationSummary = {
    user : Principal;
    userName : Text;
    lastMessage : Text;
    lastTimestamp : Int;
  };

  let directMessages = Map.empty<Text, DirectMessage>();

  var pin = "2613";

  public query func transform(input : OutCall.TransformationInput) : async OutCall.TransformationOutput {
    OutCall.transform(input);
  };

  public query func verifyPin(pinInput : Text) : async Bool {
    pinInput == pin;
  };

  public shared ({ caller }) func changePin(oldPin : Text, newPin : Text) : async {
    #ok : ();
    #err : Text;
  } {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can change PIN");
    };
    if (oldPin != pin) { return #err("Incorrect old PIN") };
    pin := newPin;
    #ok(());
  };

  public shared ({ caller }) func createInviteCode(code : Text) : async () {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: Only admins can create invite codes");
    };
    InviteLinks.generateInviteCode(inviteLinksState, code);
  };

  public query ({ caller }) func getInviteCodes() : async [InviteLinks.InviteCode] {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: Only admins can view invite codes");
    };
    InviteLinks.getInviteCodes(inviteLinksState);
  };

  public shared ({ caller }) func registerWithInvite(inviteCode : Text, username : Text) : async {
    #ok : ();
    #err : Text;
  } {
    if (caller.isAnonymous()) { return #err("Must be logged in to register") };
    switch (accessControlState.userRoles.get(caller)) {
      case (?_) { return #err("Already registered") };
      case (null) {};
    };
    switch (inviteLinksState.inviteCodes.get(inviteCode)) {
      case (null) { return #err("Invalid invite code") };
      case (?invite) {
        if (invite.used) { return #err("Invite code already used") };
        let updatedInvite : InviteLinks.InviteCode = { invite with used = true };
        inviteLinksState.inviteCodes.add(inviteCode, updatedInvite);
        accessControlState.userRoles.add(caller, #user);
        userProfiles.add(caller, { name = username });
        #ok(());
      };
    };
  };

  public query ({ caller }) func getMyProfile() : async ?UserProfile {
    userProfiles.get(caller);
  };

  public shared ({ caller }) func updateMyProfile(profile : UserProfile) : async () {
    if (not AccessControl.hasPermission(accessControlState, caller, #user)) {
      Runtime.trap("Unauthorized: Only users can update profiles");
    };
    userProfiles.add(caller, profile);
  };

  public query ({ caller }) func getAllUsers() : async [(Principal, UserProfile)] {
    if (not AccessControl.hasPermission(accessControlState, caller, #user)) {
      Runtime.trap("Unauthorized: Only users can list users");
    };
    userProfiles.entries().toArray();
  };

  public shared ({ caller }) func sendDirectMessage(recipient : Principal, content : Text, attachmentUrl : ?Text) : async Text {
    if (not AccessControl.hasPermission(accessControlState, caller, #user)) {
      Runtime.trap("Unauthorized: Only users can send messages");
    };
    let msgId = Time.now().toText() # "|" # caller.toText();
    let msg : DirectMessage = {
      id = msgId;
      sender = caller;
      recipient;
      content;
      attachmentUrl;
      timestamp = Time.now();
    };
    directMessages.add(msgId, msg);
    msgId;
  };

  public query ({ caller }) func getDirectMessages(otherUser : Principal) : async [DirectMessage] {
    if (not AccessControl.hasPermission(accessControlState, caller, #user)) {
      Runtime.trap("Unauthorized: Only users can view messages");
    };
    directMessages.values().filter(func(msg : DirectMessage) : Bool {
      (msg.sender == caller and msg.recipient == otherUser) or
      (msg.sender == otherUser and msg.recipient == caller)
    }).toArray().sort(func(a : DirectMessage, b : DirectMessage) : Order.Order {
      Int.compare(a.timestamp, b.timestamp);
    });
  };

  public query ({ caller }) func getMyConversations() : async [ConversationSummary] {
    if (not AccessControl.hasPermission(accessControlState, caller, #user)) {
      Runtime.trap("Unauthorized: Only users can view conversations");
    };
    let sorted = directMessages.values().filter(func(msg : DirectMessage) : Bool {
      msg.sender == caller or msg.recipient == caller
    }).toArray().sort(func(a : DirectMessage, b : DirectMessage) : Order.Order {
      Int.compare(b.timestamp, a.timestamp);
    });

    let seen = Map.empty<Principal, Bool>();
    var convos : [ConversationSummary] = [];
    for (msg in sorted.vals()) {
      let other = if (msg.sender == caller) { msg.recipient } else { msg.sender };
      switch (seen.get(other)) {
        case (?_) {};
        case (null) {
          seen.add(other, true);
          let userName = switch (userProfiles.get(other)) {
            case (?p) { p.name };
            case (null) { other.toText() };
          };
          let entry : ConversationSummary = {
            user = other;
            userName = userName;
            lastMessage = msg.content;
            lastTimestamp = msg.timestamp;
          };
          convos := convos.concat([entry]);
        };
      };
    };
    convos;
  };

  public shared ({ caller }) func fetchWeather(lat : Float, lon : Float) : async Text {
    if (not AccessControl.hasPermission(accessControlState, caller, #user)) {
      Runtime.trap("Unauthorized: Only users can fetch weather");
    };
    let apiKey = "YOUR_API_KEY_HERE";
    let url = "https://api.openweathermap.org/data/2.5/weather?lat=" # lat.toText() #
      "&lon=" # lon.toText() #
      "&appid=" # apiKey;
    await OutCall.httpGetRequest(url, [], transform);
  };
};
