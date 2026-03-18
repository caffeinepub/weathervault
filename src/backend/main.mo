import OutCall "http-outcalls/outcall";
import Text "mo:core/Text";
import Float "mo:core/Float";
import Array "mo:core/Array";
import Order "mo:core/Order";
import Map "mo:core/Map";
import Principal "mo:core/Principal";
import Blob "mo:core/Blob";
import Time "mo:core/Time";
import Iter "mo:core/Iter";
import Runtime "mo:core/Runtime";
import Int "mo:core/Int";
import MixinAuthorization "authorization/MixinAuthorization";
import AccessControl "authorization/access-control";

actor {
  // Initialize the access control system
  let accessControlState = AccessControl.initState();
  include MixinAuthorization(accessControlState);

  // User Profile type
  public type UserProfile = {
    name : Text;
  };

  let userProfiles = Map.empty<Principal, UserProfile>();

  type Conversation = {
    id : Text;
    name : Text;
    lastMessage : Text;
    lastTimestamp : Int;
  };

  module Conversation {
    public func compare(c1 : Conversation, c2 : Conversation) : Order.Order {
      Int.compare(c2.lastTimestamp, c1.lastTimestamp);
    };
  };

  type Message = {
    id : Text;
    conversationId : Text;
    sender : Text;
    content : Text;
    timestamp : Int;
  };

  module Message {
    public func compare(m1 : Message, m2 : Message) : Order.Order {
      Int.compare(m1.timestamp, m2.timestamp);
    };
  };

  let conversations = Map.empty<Text, Conversation>();
  let messages = Map.empty<Text, Message>();

  var pin = "1234";

  // Transformation delegation
  public query ({ caller }) func transform(input : OutCall.TransformationInput) : async OutCall.TransformationOutput {
    OutCall.transform(input);
  };

  // User Profile Management
  public query ({ caller }) func getCallerUserProfile() : async ?UserProfile {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view profiles");
    };
    userProfiles.get(caller);
  };

  public query ({ caller }) func getUserProfile(user : Principal) : async ?UserProfile {
    if (caller != user and not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: Can only view your own profile");
    };
    userProfiles.get(user);
  };

  public shared ({ caller }) func saveCallerUserProfile(profile : UserProfile) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can save profiles");
    };
    userProfiles.add(caller, profile);
  };

  // PIN Management
  public query ({ caller }) func verifyPin(pinInput : Text) : async Bool {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can verify PIN");
    };
    pinInput == pin;
  };

  public shared ({ caller }) func changePin(oldPin : Text, newPin : Text) : async {
    #ok : ();
    #err : Text;
  } {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can change PIN");
    };
    if (oldPin != pin) { return (#err("Incorrect old PIN")) };
    pin := newPin;
    #ok(());
  };

  // Chat functions
  public query ({ caller }) func getConversations() : async [Conversation] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view conversations");
    };
    conversations.values().toArray().sort();
  };

  public query ({ caller }) func getMessages(conversationId : Text) : async [Message] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view messages");
    };
    messages.values().filter(
      func(msg) { msg.conversationId == conversationId }
    ).toArray().sort();
  };

  public shared ({ caller }) func sendMessage(conversationId : Text, sender : Text, content : Text) : async Text {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can send messages");
    };
    switch (conversations.get(conversationId)) {
      case (null) { Runtime.trap("Conversation does not exist") };
      case (?conv) {
        let messageId = Time.now().toText();
        let newMessage = {
          id = messageId;
          conversationId;
          sender;
          content;
          timestamp = Time.now();
        };
        messages.add(messageId, newMessage);

        let updatedConv = {
          conv with
          lastMessage = content;
          lastTimestamp = Time.now();
        };
        conversations.add(conversationId, updatedConv);
        messageId;
      };
    };
  };

  public shared ({ caller }) func createConversation(name : Text) : async Text {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can create conversations");
    };
    let conversationId = name.toLower();
    let newConv = {
      id = conversationId;
      name;
      lastMessage = "";
      lastTimestamp = Time.now();
    };
    conversations.add(conversationId, newConv);
    conversationId;
  };

  // Weather
  public shared ({ caller }) func fetchWeather(lat : Float, lon : Float) : async Text {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can fetch weather");
    };
    let apiKey = "YOUR_API_KEY_HERE";
    let url = "https://api.openweathermap.org/data/2.5/weather?lat=" # lat.toText() #
      "&lon=" # lon.toText() #
      "&appid=" # apiKey;

    await OutCall.httpGetRequest(url, [], transform);
  };

  // Init persistent state with seeded conversations - Admin only
  public shared ({ caller }) func init() : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Unauthorized: Only admins can initialize data");
    };
    
    // Seed conversations
    let conv1 = {
      id = "alice";
      name = "Alice";
      lastMessage = "Hi there!";
      lastTimestamp = Time.now() - 2000000000;
    };
    conversations.add(conv1.id, conv1);

    let conv2 = {
      id = "bob";
      name = "Bob";
      lastMessage = "Hello!";
      lastTimestamp = Time.now() - 1000000000;
    };
    conversations.add(conv2.id, conv2);

    let conv3 = {
      id = "carol";
      name = "Carol";
      lastMessage = "Hey!";
      lastTimestamp = Time.now();
    };
    conversations.add(conv3.id, conv3);

    // Seed messages for Alice
    let msg1 = {
      id = "msg1";
      conversationId = "alice";
      sender = "Alice";
      content = "Hi there!";
      timestamp = Time.now() - 2000000000;
    };
    messages.add(msg1.id, msg1);

    let msg2 = {
      id = "msg2";
      conversationId = "alice";
      sender = "You";
      content = "Hello Alice!";
      timestamp = Time.now() - 1900000000;
    };
    messages.add(msg2.id, msg2);

    // Seed messages for Bob
    let msg3 = {
      id = "msg3";
      conversationId = "bob";
      sender = "Bob";
      content = "Hello!";
      timestamp = Time.now() - 1000000000;
    };
    messages.add(msg3.id, msg3);

    let msg4 = {
      id = "msg4";
      conversationId = "bob";
      sender = "You";
      content = "Hi Bob!";
      timestamp = Time.now() - 900000000;
    };
    messages.add(msg4.id, msg4);

    // Seed messages for Carol
    let msg5 = {
      id = "msg5";
      conversationId = "carol";
      sender = "Carol";
      content = "Hey!";
      timestamp = Time.now() - 100000000;
    };
    messages.add(msg5.id, msg5);

    let msg6 = {
      id = "msg6";
      conversationId = "carol";
      sender = "You";
      content = "Hey Carol!";
      timestamp = Time.now();
    };
    messages.add(msg6.id, msg6);
  };
};
