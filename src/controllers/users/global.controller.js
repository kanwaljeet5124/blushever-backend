const catchAsync = require('../../utils/catchAsync');
const {workoutService, recipeService, blogService} = require('../../services');
const {playlistController} = require("../../controllers")

const globalSearch = catchAsync(async (req, res) => {
    try {
        const { module, keyword } = req.query;
        let data;

        if(!keyword){
            return res.status(200).send({
                status: true,
                data: [],
                message: "Please provide keyword for better search results."
            });
        }
        if (!module || module === 'workout') {
            const { workouts } = await workoutService.advancedNameSearchWorkouts({
                query: { ...req.query,fields: "_id,name,image,duration,intensity,categories,isFeatured,isPublished,isDeleted" }
            });
            data = workouts;
        } 
        else if (module === 'recipe') {
            const { recipes } = await recipeService.advancedNameSearchRecipes({
                query: { ...req.query,isPublished: 'true',isDeleted: 'false',fields: "_id,name,image" }
            });
            data = recipes;
        } 
        else if (module === 'blog') {
            const { blogs } = await blogService.advancedNameSearchBlogs({
                query: { ...req.query,isPublished: 'true',isDeleted: 'false',fields: "name,_id,image" }
            });
            data = blogs;
        } 
        else if (module === 'music') {
            const { playlists } = await playlistController.advancedNameSearchPlaylist({
                query: { ...req.query,isActive: 'true',isDeleted: 'false',fields: "name,_id,image,duration" }
            });
            data = playlists;
        }
        else {
            return res.status(400).send({
                status: false,
                message: "Invalid module provided. Valid values are: workout, recipe, blog."
            });
        }

        res.status(200).send({
            status: true,
            data: data
        });
    } catch (e) {
        console.error(e);
        res.status(500).send({
            status: false,
            message: "Error while fetching the search results."
        });
    }
});

module.exports = {
    globalSearch
}