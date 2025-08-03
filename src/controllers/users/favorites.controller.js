const catchAsync = require('../../utils/catchAsync');
const {favoriteService} = require('../../services');
const httpStatus = require('http-status');
const mongoose = require('mongoose');

const getAllFavoritesByModule = catchAsync(async (req, res) => {
    const itemType = req.query.itemType;

    if (!itemType) {
        return res.status(httpStatus.BAD_REQUEST).json({
            status: false,
            message: 'Item Type is required in query params'
        });
    }

    const {data, pagination} = await favoriteService.getFavoritesByItemType(req);

    return res.status(httpStatus.OK).json({
        status: true, 
        data,
        pagination,
        message: `Favorites for ${itemType} fetched successfully`,
    });
});


const getFavoriteItemIdsByType = catchAsync(async (req, res) => {
    const userId = req.user.id;
    const favorites = await favoriteService.getAllFavorites(userId);

    const result = {
        workouts: [],
        recipes: [],
        blogs: []
    };

    favorites.forEach(fav => {
        const type = fav.itemType.toLowerCase();
        if (result[type]) {
            result[type].push(fav.item.toString());
        }
    });

    return res.status(200).json({
        status: true,
        data: result
    });
});

module.exports = {
    getAllFavoritesByModule,
    getFavoriteItemIdsByType
}