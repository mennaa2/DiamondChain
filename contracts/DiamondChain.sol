
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract DiamondChain {

    // =========================
    // STATE VARIABLES
    // =========================

    address public immutable dealer;

    uint256 public diamondCount;

    bool private locked;

    // =========================
    // DIAMOND STRUCT
    // =========================

    struct Diamond {
        uint256 id;
        string name;
        uint256 carat;
        string color;
        string clarity;
        string cut;
        string certificateId;
        uint256 price;
        address owner;
        bool forSale;
        uint256 registeredAt;
    }

    mapping(uint256 => Diamond) public diamonds;

    mapping(string => uint256) public certificateToDiamond;

    // =========================
    // EVENTS
    // =========================

    event DiamondRegistered(
        uint256 indexed diamondId,
        string name,
        address indexed owner,
        uint256 price
    );

    event DiamondPurchased(
        uint256 indexed diamondId,
        address indexed seller,
        address indexed buyer,
        uint256 price
    );

    event DiamondListed(
        uint256 indexed diamondId,
        address indexed owner,
        uint256 price
    );

    event DiamondPriceUpdated(
        uint256 indexed diamondId,
        uint256 oldPrice,
        uint256 newPrice
    );

    event DiamondListingCancelled(
        uint256 indexed diamondId,
        address indexed owner
    );

    // =========================
    // CONSTRUCTOR
    // =========================

    constructor() {
        dealer = msg.sender;
    }

    // =========================
    // MODIFIERS
    // =========================

    modifier onlyDealer() {
        require(
            msg.sender == dealer,
            "Only dealer can perform this action"
        );
        _;
    }

    modifier nonReentrant() {
        require(!locked, "Reentrant call");

        locked = true;
        _;

        locked = false;
    }

    // =========================
    // PERSON 1: REGISTRATION
    // =========================

    function addDiamond(
        string memory _name,
        uint256 _carat,
        string memory _color,
        string memory _clarity,
        string memory _cut,
        string memory _certificateId,
        uint256 _priceInEth
    ) public onlyDealer {

        require(
            bytes(_name).length > 0,
            "Name cannot be empty"
        );

        require(
            _carat > 0,
            "Carat must be greater than zero"
        );

        require(
            _priceInEth > 0,
            "Price must be greater than zero"
        );

        require(
            bytes(_certificateId).length > 0,
            "Certificate cannot be empty"
        );

        require(
            certificateToDiamond[_certificateId] == 0,
            "Certificate already exists"
        );

        diamondCount++;

        Diamond storage d = diamonds[diamondCount];

        d.id = diamondCount;
        d.name = _name;
        d.carat = _carat;
        d.color = _color;
        d.clarity = _clarity;
        d.cut = _cut;
        d.certificateId = _certificateId;
        d.price = _priceInEth * 1 ether;
        d.owner = msg.sender;
        d.forSale = true;
        d.registeredAt = block.timestamp;

        certificateToDiamond[_certificateId] = diamondCount;

        emit DiamondRegistered(
            diamondCount,
            _name,
            msg.sender,
            d.price
        );
    }

    // =========================
    // CERTIFICATE VERIFICATION
    // =========================

    function verifyCertificate(
        string memory _certificateId
    )
        public
        view
        returns (bool exists, uint256 diamondId)
    {
        uint256 id = certificateToDiamond[_certificateId];

        return (id != 0, id);
    }

    // =========================
    // GET DIAMOND
    // =========================

    function getDiamond(
        uint256 _id
    ) public view returns (Diamond memory) {

        require(
            diamonds[_id].id != 0,
            "Diamond not found"
        );

        return diamonds[_id];
    }

    // =========================
    // GET TOTAL DIAMONDS
    // =========================

    function getTotalDiamonds()
        public
        view
        returns (uint256)
    {
        return diamondCount;
    }

    // =========================
    // PERSON 2: BUY DIAMOND
    // =========================

    function buyDiamond(uint256 _id)
        public
        payable
        nonReentrant
    {
        Diamond storage d = diamonds[_id];

        require(
            d.id != 0,
            "Diamond not found"
        );

        require(
            d.forSale,
            "Diamond is not for sale"
        );

        require(
            msg.sender != d.owner,
            "Already the owner"
        );

        require(
            msg.value == d.price,
            "Incorrect payment"
        );

        address seller = d.owner;

        uint256 payment = msg.value;

        // Update diamond state
        d.owner = msg.sender;
        d.forSale = false;

        // Transfer ETH to seller
        (bool success, ) = payable(seller).call{
            value: payment
        }("");

        require(
            success,
            "Payment failed"
        );

        emit DiamondPurchased(
            _id,
            seller,
            msg.sender,
            payment
        );
    }

    // =========================
    // PERSON 2: LIST FOR SALE
    // =========================

    function listDiamondForSale(
        uint256 _id,
        uint256 _priceInEth
    ) public {

        Diamond storage d = diamonds[_id];

        require(
            d.id != 0,
            "Diamond not found"
        );

        require(
            msg.sender == d.owner,
            "Only owner can list diamond"
        );

        require(
            _priceInEth > 0,
            "Price must be greater than zero"
        );

        d.price = _priceInEth * 1 ether;

        d.forSale = true;

        emit DiamondListed(
            _id,
            msg.sender,
            d.price
        );
    }

    // =========================
    // PERSON 2: UPDATE PRICE
    // =========================

    function updateDiamondPrice(
        uint256 _id,
        uint256 _newPriceInEth
    ) public {

        Diamond storage d = diamonds[_id];

        require(
            d.id != 0,
            "Diamond not found"
        );

        require(
            msg.sender == d.owner,
            "Only owner can update price"
        );

        require(
            d.forSale,
            "Diamond is not for sale"
        );

        require(
            _newPriceInEth > 0,
            "Price must be greater than zero"
        );

        uint256 oldPrice = d.price;

        d.price = _newPriceInEth * 1 ether;

        emit DiamondPriceUpdated(
            _id,
            oldPrice,
            d.price
        );
    }

    // =========================
    // PERSON 2: CANCEL LISTING
    // =========================

    function cancelListing(uint256 _id) public {

        Diamond storage d = diamonds[_id];

        require(
            d.id != 0,
            "Diamond not found"
        );

        require(
            msg.sender == d.owner,
            "Only owner can cancel listing"
        );

        require(
            d.forSale,
            "Diamond is not listed"
        );

        d.forSale = false;

        emit DiamondListingCancelled(
            _id,
            msg.sender
        );
    }

    // =========================
    // PERSON 2: AVAILABLE DIAMONDS
    // =========================

    function getAvailableDiamonds()
        public
        view
        returns (Diamond[] memory)
    {
        uint256 count = 0;

        for (
            uint256 i = 1;
            i <= diamondCount;
            i++
        ) {
            if (diamonds[i].forSale) {
                count++;
            }
        }

        Diamond[] memory available =
            new Diamond[](count);

        uint256 index = 0;

        for (
            uint256 i = 1;
            i <= diamondCount;
            i++
        ) {
            if (diamonds[i].forSale) {

                available[index] = diamonds[i];

                index++;
            }
        }

        return available;
    }
}
