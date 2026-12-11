
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract DiamondChain {

    address public immutable dealer;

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

    uint256 public diamondCount;

    mapping(uint256 => Diamond) public diamonds;

    mapping(string => uint256) public certificateToDiamond;

    event DiamondRegistered(
        uint256 indexed diamondId,
        string name,
        address indexed owner,
        uint256 price
    );

    constructor() {
        dealer = msg.sender;
    }

    modifier onlyDealer() {
        require(msg.sender == dealer,
            "Only dealer can perform this action");
        _;
    }

    function addDiamond(
        string memory _name,
        uint256 _carat,
        string memory _color,
        string memory _clarity,
        string memory _cut,
        string memory _certificateId,
        uint256 _priceInEth
    ) public onlyDealer {

        require(bytes(_name).length > 0,
            "Name cannot be empty");

        require(_carat > 0,
            "Carat must be greater than zero");

        require(_priceInEth > 0,
            "Price must be greater than zero");

        require(bytes(_certificateId).length > 0,
            "Certificate cannot be empty");

        require(certificateToDiamond[_certificateId] == 0,
            "Certificate already exists");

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

    function verifyCertificate(
        string memory _certificateId
    ) public view returns (bool exists, uint256 diamondId) {

        uint256 id = certificateToDiamond[_certificateId];

        return (id != 0, id);
    }

    function getDiamond(
        uint256 _id
    ) public view returns (Diamond memory) {

        require(diamonds[_id].id != 0,
            "Diamond not found");

        return diamonds[_id];
    }

    function getTotalDiamonds()
        public view returns (uint256) {

        return diamondCount;
    }
}
